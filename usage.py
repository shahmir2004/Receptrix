"""Voice-minute metering.

`voice_usage_periods` shipped in migration 017 with the right columns and no reader
or writer, so allowances were unenforced and overage was uninvoiceable. The duration
already arrives on every Vapi end-of-call-report; this module accumulates it.

Accumulation goes through the `increment_voice_usage` RPC rather than a Python
read-modify-write, which would drop calls whenever two end-of-call reports land
together - and they routinely do.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from logging_config import get_logger
from supabase_client import get_supabase

logger = get_logger(__name__)


def _parse_ts(value: Any) -> Optional[datetime]:
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value).strip()
    if text.endswith("Z"):
        text = f"{text[:-1]}+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def current_period_bounds(business_id: str) -> tuple[date, date]:
    """The billing period a call should be counted against.

    Anchored to the subscription renewal day, not the calendar month - a calendar
    month would misalign every invoice for anyone who did not sign up on the 1st.
    Falls back to the trial start, then the business creation date.
    """
    sb = get_supabase()
    anchor: Optional[datetime] = None

    try:
        sub = sb.table("business_subscriptions").select("renews_at").eq(
            "business_id", business_id
        ).limit(1).execute()
        if sub.data:
            anchor = _parse_ts(sub.data[0].get("renews_at"))
    except Exception:
        anchor = None

    if anchor is None:
        try:
            plan = sb.table("business_plans").select("trial_started_at").eq(
                "business_id", business_id
            ).limit(1).execute()
            if plan.data:
                anchor = _parse_ts(plan.data[0].get("trial_started_at"))
        except Exception:
            anchor = None

    if anchor is None:
        try:
            biz = sb.table("businesses").select("created_at").eq(
                "id", business_id
            ).limit(1).execute()
            if biz.data:
                anchor = _parse_ts(biz.data[0].get("created_at"))
        except Exception:
            anchor = None

    today = datetime.now(timezone.utc).date()
    if anchor is None:
        start = today.replace(day=1)
        return start, _add_month(start)

    # Walk the anchor day forward/backward to the period containing today.
    anchor_day = min(anchor.day, 28)  # 28 keeps every month valid
    start = today.replace(day=anchor_day)
    if start > today:
        start = _sub_month(start)
    return start, _add_month(start)


def _add_month(value: date) -> date:
    year, month = value.year, value.month + 1
    if month > 12:
        year, month = year + 1, 1
    return value.replace(year=year, month=month)


def _sub_month(value: date) -> date:
    year, month = value.year, value.month - 1
    if month < 1:
        year, month = year - 1, 12
    return value.replace(year=year, month=month)


def record_voice_usage(
    business_id: str,
    call_sid: Optional[str],
    duration_seconds: int,
) -> Optional[dict[str, Any]]:
    """Add a completed call's minutes to the current period. Idempotent per call_sid."""
    if not business_id or duration_seconds is None or duration_seconds <= 0:
        return None

    from entitlement import get_business_plan

    plan = get_business_plan(business_id)
    period_start, period_end = current_period_bounds(business_id)

    try:
        result = get_supabase().rpc("increment_voice_usage", {
            "p_business_id": business_id,
            "p_call_sid": call_sid or "",
            "p_seconds": int(duration_seconds),
            "p_period_start": period_start.isoformat(),
            "p_period_end": period_end.isoformat(),
            "p_included_minutes": int(plan.get("included_minutes") or 0),
            "p_overage_cents": int(plan.get("overage_cents_per_minute") or 0),
        }).execute()
    except Exception:
        logger.warning("Unable to record voice usage for %s", business_id, exc_info=True)
        return None

    return result.data if isinstance(result.data, dict) else None


def usage_summary(business_id: str) -> dict[str, Any]:
    """Current-period usage for the dashboard and for overage invoicing."""
    from entitlement import get_business_plan

    plan = get_business_plan(business_id)
    period_start, period_end = current_period_bounds(business_id)
    included = int(plan.get("included_minutes") or 0)
    overage_rate = int(plan.get("overage_cents_per_minute") or 0)

    used_seconds = 0
    try:
        result = get_supabase().table("voice_usage_periods").select("used_seconds").eq(
            "business_id", business_id
        ).eq("period_start", period_start.isoformat()).limit(1).execute()
        if result.data:
            used_seconds = int(result.data[0].get("used_seconds") or 0)
    except Exception:
        logger.warning("Unable to read usage for %s", business_id, exc_info=True)

    used_minutes = used_seconds // 60
    over_minutes = max(0, used_minutes - included)
    return {
        "period_start": period_start.isoformat(),
        "period_end": period_end.isoformat(),
        "included_minutes": included,
        "used_minutes": used_minutes,
        "remaining_minutes": max(0, included - used_minutes),
        "overage_minutes": over_minutes,
        "overage_cents": over_minutes * overage_rate,
    }
