"""Single source of truth for "may this tenant use voice right now".

Before this module the answer was spread across four half-synced fields -
`businesses.voice_features_enabled`, `businesses.billing_status`,
`vapi_phone_numbers.status` and `business_subscriptions.status` - two of which were
only ever written from one code path. Trials did not exist, and a cancelled
subscription cut service instantly even though the customer had paid through the end
of the period.

Everything here resolves from `business_plans.service_state` plus the live
subscription row, and projects the result back onto the legacy fields so existing
readers stay correct.
"""
from __future__ import annotations

import os
import threading
import time
from dataclasses import dataclass, replace
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from billing import demo_bypass_allows, get_subscription, is_subscription_active
from logging_config import get_logger
from supabase_client import get_supabase

logger = get_logger(__name__)

# An uncached Supabase round trip inside a live call is dead air on the line, so the
# voice path reads through a short TTL cache. Writes invalidate explicitly.
_CACHE_TTL_SECONDS = 60.0
_cache: dict[str, tuple[float, "Entitlement"]] = {}
_cache_lock = threading.Lock()

SERVICE_STATES = ("setup", "trialing", "active", "degraded", "suspended", "cancelled")

# Terms used when a business has no business_plans row yet. Deliberately conservative:
# no trial, no allowance assumptions - such a tenant is governed purely by whether it
# has an active subscription, which is exactly the pre-existing behaviour.
_DEFAULT_PLAN: dict[str, Any] = {
    "service_state": "setup",
    "trial_days": 0,
    "trial_started_at": None,
    "trial_ends_at": None,
    "trial_outcome": "none",
    "grace_period_days": 0,
    "included_minutes": 0,
    "monthly_price_cents": 0,
}


@dataclass(frozen=True)
class Entitlement:
    business_id: str
    allowed: bool
    state: str
    reason: str
    trial_ends_at: Optional[datetime] = None
    trial_seconds_remaining: Optional[int] = None
    included_minutes: int = 0
    used_minutes: int = 0
    hipaa_enabled: bool = False
    subscription_status: Optional[str] = None

    def to_public_dict(self) -> dict[str, Any]:
        """Shape sent to the dashboard. The frontend must not re-derive any of this."""
        return {
            "allowed": self.allowed,
            "state": self.state,
            "reason": self.reason,
            "trial_ends_at": self.trial_ends_at.isoformat() if self.trial_ends_at else None,
            "trial_seconds_remaining": self.trial_seconds_remaining,
            "included_minutes": self.included_minutes,
            "used_minutes": self.used_minutes,
            "hipaa_enabled": self.hipaa_enabled,
            "subscription_status": self.subscription_status,
        }


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _parse_ts(value: Any) -> Optional[datetime]:
    """Parse a Supabase timestamptz. Naive values are assumed UTC."""
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value).strip()
    if not text:
        return None
    if text.endswith("Z"):
        text = f"{text[:-1]}+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        logger.warning("Unparseable timestamp from Supabase: %r", value)
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def get_business_plan(business_id: str) -> dict[str, Any]:
    """Commercial terms for a business, falling back to conservative defaults."""
    try:
        result = get_supabase().table("business_plans").select("*").eq(
            "business_id", business_id
        ).limit(1).execute()
    except Exception:
        logger.warning("Unable to load business_plans for %s", business_id, exc_info=True)
        return dict(_DEFAULT_PLAN)
    if result.data:
        return {**_DEFAULT_PLAN, **result.data[0]}
    return dict(_DEFAULT_PLAN)


def _used_minutes(business_id: str) -> int:
    try:
        result = get_supabase().table("voice_usage_periods").select(
            "used_seconds"
        ).eq("business_id", business_id).order("period_start", desc=True).limit(1).execute()
    except Exception:
        return 0
    if not result.data:
        return 0
    return int((result.data[0].get("used_seconds") or 0) // 60)


def _hipaa_enabled(business_id: str) -> bool:
    try:
        result = get_supabase().table("businesses").select("hipaa_mode").eq(
            "id", business_id
        ).limit(1).execute()
    except Exception:
        return False
    return bool(result.data and result.data[0].get("hipaa_mode"))


def evaluate_entitlement(business_id: str, *, use_cache: bool = True) -> Entitlement:
    """Decide whether a tenant may use voice, and why."""
    business_id = str(business_id or "").strip()
    if not business_id:
        return Entitlement("", False, "suspended", "no_business", subscription_status=None)

    if use_cache:
        with _cache_lock:
            cached = _cache.get(business_id)
            if cached and cached[0] > time.monotonic():
                return cached[1]

    entitlement = _evaluate_uncached(business_id)

    with _cache_lock:
        _cache[business_id] = (time.monotonic() + _CACHE_TTL_SECONDS, entitlement)
    return entitlement


def _evaluate_uncached(business_id: str) -> Entitlement:
    if demo_bypass_allows(business_id):
        return Entitlement(
            business_id, True, "active", "demo_bypass",
            included_minutes=0, used_minutes=0, hipaa_enabled=False,
            subscription_status="active",
        )

    plan = get_business_plan(business_id)
    now = _now()
    included_minutes = int(plan.get("included_minutes") or 0)
    used_minutes = _used_minutes(business_id)
    hipaa = _hipaa_enabled(business_id)

    def build(allowed: bool, state: str, reason: str, **extra: Any) -> Entitlement:
        return Entitlement(
            business_id=business_id,
            allowed=allowed,
            state=state,
            reason=reason,
            included_minutes=included_minutes,
            used_minutes=used_minutes,
            hipaa_enabled=hipaa,
            **extra,
        )

    # 1. An explicit operational stop always wins.
    service_state = str(plan.get("service_state") or "setup")
    if service_state in {"suspended", "cancelled"}:
        return build(False, service_state, f"service_state_{service_state}")

    # 2. A live subscription. A cancelled subscription remains entitled until
    #    ends_at - the customer paid for that period and this is their main phone
    #    line. ends_at was stored but never read before.
    subscription = get_subscription(business_id)
    sub_status = (subscription.get("status") or "").lower()
    ends_at = _parse_ts(subscription.get("ends_at"))

    if is_subscription_active(sub_status):
        return build(True, "active", "subscription_active", subscription_status=sub_status)

    if sub_status in {"cancelled", "expired", "paused"} and ends_at and ends_at > now:
        return build(True, "active", "subscription_paid_through", subscription_status=sub_status)

    # 3. Trial. The clock starts on first verified inbound call, not at signup.
    trial_ends_at = _parse_ts(plan.get("trial_ends_at"))
    trial_outcome = str(plan.get("trial_outcome") or "none")

    if trial_outcome == "running" and trial_ends_at:
        if trial_ends_at > now:
            remaining = int((trial_ends_at - now).total_seconds())
            return build(
                True, "trialing", "trial_running",
                trial_ends_at=trial_ends_at,
                trial_seconds_remaining=remaining,
                subscription_status=sub_status or None,
            )

        # 4. Grace window after expiry: degrade, never hard-cut a live practice line.
        grace_days = int(plan.get("grace_period_days") or 0)
        if grace_days and trial_ends_at + timedelta(days=grace_days) > now:
            return build(
                True, "degraded", "trial_expired_grace",
                trial_ends_at=trial_ends_at,
                trial_seconds_remaining=0,
                subscription_status=sub_status or None,
            )

        return build(
            False, "suspended", "trial_expired",
            trial_ends_at=trial_ends_at,
            trial_seconds_remaining=0,
            subscription_status=sub_status or None,
        )

    return build(False, "setup", f"no_active_subscription:{sub_status or 'none'}",
                 subscription_status=sub_status or None)


def invalidate_entitlement_cache(business_id: Optional[str] = None) -> None:
    with _cache_lock:
        if business_id:
            _cache.pop(str(business_id), None)
        else:
            _cache.clear()


def apply_entitlement(entitlement: Entitlement) -> None:
    """Project the decision onto the legacy fields other code still reads."""
    if not entitlement.business_id:
        return
    sb = get_supabase()
    try:
        sb.table("businesses").update({
            "voice_features_enabled": entitlement.allowed,
            "billing_status": entitlement.state,
        }).eq("id", entitlement.business_id).execute()
    except Exception:
        logger.warning("Unable to project entitlement onto businesses row", exc_info=True)

    try:
        sb.table("business_plans").update({
            "service_state": entitlement.state,
            "service_state_reason": entitlement.reason,
            "service_state_changed_at": _now().isoformat(),
        }).eq("business_id", entitlement.business_id).execute()
    except Exception:
        logger.warning("Unable to persist service_state", exc_info=True)

    invalidate_entitlement_cache(entitlement.business_id)


def start_trial_if_unstarted(business_id: str) -> Optional[datetime]:
    """Begin the trial clock. Called when a phone line is first verified by a real
    inbound call - never at signup, because number setup is never same-day.

    Returns the computed expiry, or None if no trial applies or one already ran.
    """
    plan = get_business_plan(business_id)
    trial_days = int(plan.get("trial_days") or 0)
    if trial_days <= 0:
        return None
    if str(plan.get("trial_outcome") or "none") != "none":
        return None

    started = _now()
    ends = started + timedelta(days=trial_days)
    try:
        get_supabase().table("business_plans").update({
            "trial_started_at": started.isoformat(),
            "trial_ends_at": ends.isoformat(),
            "trial_outcome": "running",
            "service_state": "trialing",
            "service_state_reason": "trial_started_on_line_verification",
            "service_state_changed_at": started.isoformat(),
        }).eq("business_id", business_id).execute()
    except Exception:
        logger.exception("Unable to start trial for %s", business_id)
        return None

    invalidate_entitlement_cache(business_id)
    logger.info("Trial started for %s, %s days, ends %s", business_id, trial_days, ends.isoformat())
    return ends


def mark_trial_converted(business_id: str) -> None:
    try:
        get_supabase().table("business_plans").update({
            "trial_outcome": "converted",
        }).eq("business_id", business_id).eq("trial_outcome", "running").execute()
    except Exception:
        logger.warning("Unable to mark trial converted for %s", business_id, exc_info=True)
    invalidate_entitlement_cache(business_id)


def _primary_line(business_id: str) -> Optional[dict[str, Any]]:
    try:
        result = get_supabase().table("vapi_phone_numbers").select("*").eq(
            "business_id", business_id
        ).eq("is_primary", True).limit(1).execute()
    except Exception:
        return None
    return result.data[0] if result.data else None


async def degrade_voice_for_business(business_id: str, reason: str = "entitlement_lapsed") -> bool:
    """Swap the assistant to a take-a-message persona, leaving the line up.

    Hard-disabling a dental practice's published number means their phone stops
    working during business hours. Degrading keeps callers served while making the
    lapse unmistakable to the owner.
    """
    line = _primary_line(business_id)
    if not line or not line.get("vapi_assistant_id"):
        return False

    from vapi_client import VapiClient  # local import: avoids a cycle at module load

    settings = {}
    try:
        result = get_supabase().table("ai_receptionist_settings").select("*").eq(
            "business_id", business_id
        ).limit(1).execute()
        settings = result.data[0] if result.data else {}
    except Exception:
        settings = {}

    transfer_phone = (settings.get("transfer_phone") or "").strip()
    first_message = (
        "Thanks for calling. Our scheduling assistant isn't available right now - "
        "please leave your name and number and we'll call you straight back."
    )
    payload: dict[str, Any] = {
        "firstMessage": first_message,
        "model": {
            "provider": os.getenv("VAPI_MODEL_PROVIDER", "openai"),
            "model": os.getenv("VAPI_MODEL", "gpt-4o-mini"),
            "messages": [{
                "role": "system",
                "content": (
                    "You are a message-taking service. You cannot check availability or "
                    "book appointments. Politely take the caller's name, phone number and "
                    "reason for calling, confirm them back, and end the call. "
                    + (f"If the caller needs someone urgently, transfer them to {transfer_phone}."
                       if transfer_phone else "")
                ),
            }],
        },
    }

    try:
        await VapiClient().update_assistant(line["vapi_assistant_id"], payload)
    except Exception:
        logger.exception("Unable to degrade assistant for %s", business_id)
        return False

    try:
        get_supabase().table("business_plans").update({
            "service_state": "degraded",
            "service_state_reason": reason,
            "service_state_changed_at": _now().isoformat(),
        }).eq("business_id", business_id).execute()
    except Exception:
        logger.warning("Degraded assistant but could not persist service_state", exc_info=True)

    invalidate_entitlement_cache(business_id)
    logger.info("Degraded voice for %s (%s)", business_id, reason)
    return True


async def disable_voice_for_business(business_id: str, reason: str = "entitlement_suspended") -> bool:
    """Take the line out of service. Only from an admin action or after the grace
    window - never automatically on day one of an expiry."""
    sb = get_supabase()
    try:
        sb.table("vapi_phone_numbers").update({"status": "suspended"}).eq(
            "business_id", business_id
        ).execute()
        sb.table("businesses").update({"voice_features_enabled": False}).eq(
            "id", business_id
        ).execute()
        sb.table("business_plans").update({
            "service_state": "suspended",
            "service_state_reason": reason,
            "service_state_changed_at": _now().isoformat(),
        }).eq("business_id", business_id).execute()
    except Exception:
        logger.exception("Unable to suspend voice for %s", business_id)
        return False

    invalidate_entitlement_cache(business_id)
    logger.info("Suspended voice for %s (%s)", business_id, reason)
    return True


async def enable_voice_for_business(business_id: str) -> bool:
    sb = get_supabase()
    try:
        sb.table("vapi_phone_numbers").update({"status": "active"}).eq(
            "business_id", business_id
        ).execute()
        sb.table("businesses").update({"voice_features_enabled": True}).eq(
            "id", business_id
        ).execute()
    except Exception:
        logger.exception("Unable to re-enable voice for %s", business_id)
        return False
    invalidate_entitlement_cache(business_id)
    return True


def billing_allows_voice(business_id: str) -> bool:
    """Back-compatible boolean for the existing 402 gates."""
    return evaluate_entitlement(business_id).allowed
