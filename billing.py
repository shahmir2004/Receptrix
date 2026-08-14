"""Billing helpers for Receptrix Lemon Squeezy plans."""

from __future__ import annotations

import hashlib
import os
from datetime import datetime
from typing import Any, Optional

from logging_config import get_logger
from supabase_client import get_supabase

logger = get_logger(__name__)


MEDICAL_CLINIC_PLAN_ID = "medical_clinic_monthly"
DENTAL_CLINIC_PLAN_ID = "dental_clinic_monthly"
GENERAL_BUSINESS_PLAN_ID = "general_business_monthly"
MEDICAL_CLINIC_PRICE_CENTS = 29999
DENTAL_CLINIC_PRICE_CENTS = 39999
GENERAL_BUSINESS_PRICE_CENTS = 19999

RECEPTRIX_PLAN_ID = "receptrix_monthly"
ONBOARDING_PLAN_ID = "receptrix_onboarding"

# Fallback only, for a business with no business_plans row yet.
DEFAULT_MONTHLY_PRICE_CENTS = 59900
DEFAULT_INCLUDED_MINUTES = 2500


def plan_terms(business_id: str) -> dict[str, Any]:
    """Commercial terms for a business, from the per-client contract row.

    Pricing used to be derived from `business_type`, which could not express a
    negotiated price, a custom allowance, an onboarding fee or a concession. That
    lives in `business_plans` now; this reads it and falls back to the defaults only
    when no contract row exists yet.
    """
    row: dict[str, Any] = {}
    try:
        result = get_supabase().table("business_plans").select("*").eq(
            "business_id", business_id
        ).limit(1).execute()
        row = result.data[0] if result.data else {}
    except Exception:
        logger.warning("Unable to load business_plans for %s", business_id, exc_info=True)
        row = {}

    price_cents = int(row.get("monthly_price_cents") or DEFAULT_MONTHLY_PRICE_CENTS)
    included_minutes = int(row.get("included_minutes") or DEFAULT_INCLUDED_MINUTES)
    return {
        "id": RECEPTRIX_PLAN_ID,
        "name": row.get("display_name") or "Receptrix",
        "price_cents": price_cents,
        "included_minutes": included_minutes,
        "overage_cents_per_minute": int(row.get("overage_cents_per_minute") or 0),
        "currency": row.get("currency") or "USD",
        "interval": row.get("billing_interval") or "month",
        # A per-client LS variant, when one exists, takes precedence over the shared
        # variant + custom_price. Set it to enable usage-based overage billing later.
        "provider_variant_id": (row.get("provider_variant_id") or "").strip() or None,
        "variant_env": "LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID",
        "description": (
            f"${price_cents / 100:,.2f}/month AI receptionist, "
            f"{included_minutes:,} voice minutes included."
        ),
        "onboarding_fee_cents": int(row.get("onboarding_fee_cents") or 0),
        "onboarding_discount_cents": int(row.get("onboarding_discount_cents") or 0),
        "onboarding_fee_status": row.get("onboarding_fee_status") or "not_required",
        "provider_onboarding_variant_id": (row.get("provider_onboarding_variant_id") or "").strip() or None,
        "has_contract": bool(row),
    }


def _plan_for_business_type(business_type: str) -> dict[str, Any]:
    normalized = (business_type or "").strip().lower()
    if normalized == "general_business":
        return {
            "id": GENERAL_BUSINESS_PLAN_ID,
            "name": "Receptrix General Business",
            "price_cents": GENERAL_BUSINESS_PRICE_CENTS,
            "variant_env": "LEMONSQUEEZY_GENERAL_VARIANT_ID",
            "description": "$199.99/month AI receptionist for service businesses.",
        }
    if normalized == "dental_clinic":
        return {
            "id": DENTAL_CLINIC_PLAN_ID,
            "name": "Receptrix Dental Clinic",
            "price_cents": DENTAL_CLINIC_PRICE_CENTS,
            "variant_env": "LEMONSQUEEZY_DENTAL_VARIANT_ID",
            "description": "$399.99/month AI receptionist for US dental clinics.",
        }
    return {
        "id": MEDICAL_CLINIC_PLAN_ID,
        "name": "Receptrix Medical Clinic",
        "price_cents": MEDICAL_CLINIC_PRICE_CENTS,
        "variant_env": "LEMONSQUEEZY_MEDICAL_VARIANT_ID",
        "description": "$299.99/month AI receptionist for US medical clinics.",
    }


def pricing_plans() -> list[dict[str, Any]]:
    """Return public pricing plans without exposing provider ids."""
    return [
        {
            "id": MEDICAL_CLINIC_PLAN_ID,
            "name": "Medical Clinic",
            "business_type": "medical_clinic",
            "price_cents": MEDICAL_CLINIC_PRICE_CENTS,
            "currency": "USD",
            "interval": "month",
            "included_vapi_numbers": 1,
            "included_voice_minutes": 500,
            "features": [
                "Vapi US phone number",
                "AI receptionist configured for clinics",
                "Live appointment scheduling into Receptrix",
                "HIPAA-ready call handling",
                "Dashboard AI settings and test calls",
            ],
        },
        {
            "id": DENTAL_CLINIC_PLAN_ID,
            "name": "Dental Clinic",
            "business_type": "dental_clinic",
            "price_cents": DENTAL_CLINIC_PRICE_CENTS,
            "currency": "USD",
            "interval": "month",
            "included_vapi_numbers": 1,
            "included_voice_minutes": 500,
            "features": [
                "Vapi US phone number",
                "AI receptionist configured for dental offices",
                "Live appointment scheduling into Receptrix",
                "HIPAA-ready call handling",
                "Dashboard AI settings and test calls",
            ],
        },
        {
            "id": GENERAL_BUSINESS_PLAN_ID,
            "name": "General Business",
            "business_type": "general_business",
            "price_cents": GENERAL_BUSINESS_PRICE_CENTS,
            "currency": "USD",
            "interval": "month",
            "included_vapi_numbers": 1,
            "included_voice_minutes": 500,
            "features": [
                "Vapi US phone number",
                "AI receptionist configured for service businesses",
                "Live appointment scheduling into Receptrix",
                "Services, hours, and greeting controls",
                "Dashboard AI settings and test calls",
            ],
        },
    ]


def is_subscription_active(status: Optional[str]) -> bool:
    return (status or "").lower() in {"active", "paid", "trialing", "on_trial"}


DEFAULT_DEMO_BUSINESS_ID = "00000000-0000-0000-0000-000000000001"


def demo_bypass_allows(business_id: str) -> bool:
    """Whether BYPASS_BILLING_FOR_DEMO applies to this business.

    Scoped to the seeded demo business only. The flag used to be global, so a single
    stray env var in production granted every tenant unlimited free voice service -
    real Vapi minutes on our bill, with no subscription and no visible signal.
    """
    if os.getenv("BYPASS_BILLING_FOR_DEMO", "false").lower() not in {"1", "true", "yes", "on"}:
        return False
    demo_business_id = os.getenv("VAPI_DEMO_BUSINESS_ID", "").strip() or DEFAULT_DEMO_BUSINESS_ID
    return str(business_id or "").strip().lower() == demo_business_id.lower()


def get_subscription(business_id: str) -> dict[str, Any]:
    """Fetch the latest stored subscription state for a business."""
    sb = get_supabase()
    # Terms come from the per-client contract, never from business_type. Deriving
    # price from the tenant's industry could not express a negotiated rate and would
    # quote this customer a number they never agreed to.
    plan = plan_terms(business_id)
    plan_summary = {
        "id": plan["id"],
        "name": plan["name"],
        "price_cents": plan["price_cents"],
        "currency": plan["currency"],
        "interval": plan["interval"],
        "included_minutes": plan["included_minutes"],
    }
    result = sb.table("business_subscriptions").select("*").eq(
        "business_id", business_id
    ).order("updated_at", desc=True).limit(1).execute()
    if result.data:
        sub = result.data[0]
        sub["voice_features_enabled"] = is_subscription_active(sub.get("status"))
        sub["plan"] = plan_summary
        return sub
    if demo_bypass_allows(business_id):
        return {
            "business_id": business_id,
            "plan_id": plan["id"],
            "plan": plan_summary,
            "status": "active",
            "voice_features_enabled": True,
            "demo_billing_bypass": True,
        }
    return {
        "business_id": business_id,
        "plan_id": plan["id"],
        "plan": plan_summary,
        "status": "pending",
        "voice_features_enabled": False,
    }


def sync_business_billing_status(business_id: str, status: str) -> None:
    sb = get_supabase()
    sb.table("businesses").update({
        "billing_status": status,
        "voice_features_enabled": is_subscription_active(status),
    }).eq("id", business_id).execute()


def mark_onboarding_fee_paid(business_id: str, order_id: str = "") -> None:
    try:
        get_supabase().table("business_plans").update({
            "onboarding_fee_status": "paid",
            "onboarding_fee_paid_at": datetime.now().isoformat(),
            "onboarding_order_id": str(order_id or ""),
        }).eq("business_id", business_id).execute()
        logger.info("Onboarding fee marked paid for %s (order %s)", business_id, order_id)
    except Exception:
        logger.exception("Unable to mark onboarding fee paid for %s", business_id)


def event_signature(raw_body: bytes) -> str:
    """Per-delivery identity for a webhook body.

    provider_event_id cannot serve this purpose: Lemon Squeezy sends the webhook
    *configuration* id in meta.webhook_id and the subscription id in data.id, both of
    which are constant across deliveries.
    """
    return hashlib.sha256(raw_body or b"").hexdigest()


class _DuplicateDelivery(Exception):
    """Raised when the same webhook body has already been recorded."""


def _insert_billing_event(
    sb: Any,
    business_id: Optional[str],
    event_name: str,
    provider: str,
    signature: Optional[str],
    event: dict,
    now: str,
) -> None:
    meta = event.get("meta", {}) if isinstance(event.get("meta"), dict) else {}
    data = event.get("data", {}) if isinstance(event.get("data"), dict) else {}
    try:
        sb.table("billing_events").insert({
            "business_id": business_id,
            "provider": provider,
            "event_name": event_name,
            "provider_event_id": str(meta.get("webhook_id") or data.get("id") or ""),
            "event_signature": signature,
            "payload": event,
            "created_at": now,
        }).execute()
    except Exception as exc:
        message = str(exc).lower()
        if "duplicate" in message or "unique" in message:
            raise _DuplicateDelivery from exc
        raise




def persist_webhook_result(result: Any, event: dict[str, Any], raw_body: Optional[bytes] = None) -> dict[str, Any]:
    """Record a normalised provider event and move subscription state.

    Provider-agnostic by design: it takes a `payments.WebhookResult`, so adding a
    processor means writing a parser, not touching persistence, entitlement or the
    dashboard.

    Never raises for an unresolvable tenant. A non-2xx makes most providers retry the
    delivery indefinitely and eventually disable the endpoint, at which point every
    subscription state silently freezes. An event we cannot place is an operations
    problem, so it is recorded with a null business_id and surfaced in the logs.
    """
    sb = get_supabase()
    signature = event_signature(raw_body) if raw_body is not None else None
    now = datetime.now().isoformat()
    business_id = result.business_id
    event_name = result.event_name

    if signature:
        seen = sb.table("billing_events").select("id").eq(
            "event_signature", signature
        ).limit(1).execute()
        if seen.data:
            logger.info("Ignoring duplicate %s delivery: %s", result.kind, event_name)
            return {"business_id": business_id, "status": "duplicate", "event_name": event_name, "duplicate": True}

    provider = str(event.get("__provider__") or "lemonsqueezy")

    # A one-time onboarding order is not a subscription event. Letting it through the
    # upsert below would write an order status ("paid") over the real subscription
    # row and, on a refund, switch a paying customer's service off.
    if result.kind == "onboarding_fee":
        if business_id and event_name in {"order_created", "invoice_paid"}:
            mark_onboarding_fee_paid(business_id, result.provider_subscription_id or "")
        try:
            _insert_billing_event(sb, business_id, event_name, provider, signature, event, now)
        except _DuplicateDelivery:
            return {"business_id": business_id, "status": "duplicate", "event_name": event_name, "duplicate": True}
        return {"business_id": business_id, "status": "onboarding_fee", "event_name": event_name}

    if business_id:
        row: dict[str, Any] = {
            "business_id": business_id,
            "plan_id": RECEPTRIX_PLAN_ID,
            "provider": provider,
            "status": result.status,
            "raw_event_type": event_name,
            "updated_at": now,
        }
        if result.provider_subscription_id:
            row["provider_subscription_id"] = result.provider_subscription_id
        if result.provider_customer_id:
            row["provider_customer_id"] = result.provider_customer_id
        if result.renews_at:
            row["renews_at"] = result.renews_at
        if result.ends_at:
            row["ends_at"] = result.ends_at
        if result.customer_portal_url:
            row["customer_portal_url"] = result.customer_portal_url
        sb.table("business_subscriptions").upsert(row, on_conflict="business_id").execute()

    try:
        _insert_billing_event(sb, business_id, event_name, provider, signature, event, now)
    except _DuplicateDelivery:
        return {"business_id": business_id, "status": "duplicate", "event_name": event_name, "duplicate": True}

    if business_id:
        sync_business_billing_status(business_id, result.status)
    else:
        logger.error(
            "Unresolvable %s webhook recorded for manual review: event=%s subscription_id=%s",
            provider, event_name, result.provider_subscription_id,
        )

    return {
        "business_id": business_id,
        "status": result.status,
        "event_name": event_name,
        "resolved_by": result.resolved_by,
    }
