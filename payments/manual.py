"""Offline settlement - Payoneer, Wise, or bank transfer.

Used when no merchant-of-record account is available. An invoice is raised in
`manual_invoices`, the customer pays out of band, and an operator marks it settled.
Entitlement then resolves exactly as it would after a processor webhook, because it
reads `business_subscriptions` and `business_plans` rather than anything provider-
specific.
"""
from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from logging_config import get_logger
from supabase_client import get_supabase

from .base import CheckoutSession, WebhookResult

logger = get_logger(__name__)

PROVIDER_NAME = "manual"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _payment_instructions(amount_cents: int, reference: str, due_at: datetime) -> dict[str, Any]:
    """Where to send the money. Everything is env-driven so no bank detail is in code."""
    return {
        "method": os.getenv("MANUAL_PAYMENT_METHOD", "Payoneer"),
        "payable_to": os.getenv("MANUAL_PAYMENT_PAYEE", "").strip(),
        "email": os.getenv("MANUAL_PAYMENT_EMAIL", "").strip(),
        "detail": os.getenv("MANUAL_PAYMENT_DETAIL", "").strip(),
        "amount_cents": amount_cents,
        "currency": "USD",
        "reference": reference,
        "due_at": due_at.date().isoformat(),
        "note": (
            "Include the reference so we can match your payment. Your line is "
            "activated as soon as it clears - usually the same business day."
        ),
    }


def _create_invoice(
    business_id: str,
    kind: str,
    amount_cents: int,
    description: str,
    period_start: Optional[str] = None,
    period_end: Optional[str] = None,
) -> dict[str, Any]:
    """Raise an invoice, reusing any open one for the same charge.

    Reuse matters: a customer clicking twice must not generate two payable invoices
    for the same month.
    """
    sb = get_supabase()

    existing = sb.table("manual_invoices").select("*").eq(
        "business_id", business_id
    ).eq("kind", kind).eq("status", "issued").limit(1).execute()
    if existing.data:
        return existing.data[0]

    due_days = int(os.getenv("MANUAL_INVOICE_DUE_DAYS", "7"))
    row = {
        "business_id": business_id,
        "kind": kind,
        "amount_cents": amount_cents,
        "currency": "USD",
        "description": description,
        "period_start": period_start,
        "period_end": period_end,
        "status": "issued",
        "issued_at": _now().isoformat(),
        "due_at": (_now() + timedelta(days=due_days)).isoformat(),
    }
    created = sb.table("manual_invoices").insert(row).execute()
    return created.data[0] if created.data else row


class ManualProvider:
    """Invoice-and-settle, with no card processing."""

    name = PROVIDER_NAME
    supports_hosted_checkout = False
    supports_webhooks = False

    async def start_subscription(self, business_id: str, user_email: str = "") -> CheckoutSession:
        from billing import plan_terms
        from usage import current_period_bounds

        terms = plan_terms(business_id)
        period_start, period_end = current_period_bounds(business_id)
        invoice = _create_invoice(
            business_id,
            "subscription",
            terms["price_cents"],
            f"{terms['name']} - {terms['included_minutes']:,} voice minutes",
            period_start.isoformat(),
            period_end.isoformat(),
        )
        reference = _reference_for(invoice)
        return CheckoutSession(
            kind="subscription",
            provider=self.name,
            amount_cents=int(invoice["amount_cents"]),
            reference=reference,
            instructions=_payment_instructions(
                int(invoice["amount_cents"]), reference, _due_at(invoice)
            ),
            extra={"invoice_id": invoice.get("id"), "period_end": invoice.get("period_end")},
        )

    async def start_onboarding_fee(self, business_id: str, user_email: str = "") -> CheckoutSession:
        from billing import plan_terms

        terms = plan_terms(business_id)
        if terms["onboarding_fee_status"] in {"paid", "waived", "not_required"}:
            raise RuntimeError(f"No onboarding fee is due (status: {terms['onboarding_fee_status']}).")

        amount = max(0, terms["onboarding_fee_cents"] - terms["onboarding_discount_cents"])
        if amount <= 0:
            raise RuntimeError("Onboarding fee is fully discounted; mark it waived instead of invoicing $0.")

        invoice = _create_invoice(
            business_id,
            "onboarding_fee",
            amount,
            "Receptrix onboarding & setup (one-time)",
        )
        reference = _reference_for(invoice)
        return CheckoutSession(
            kind="onboarding_fee",
            provider=self.name,
            amount_cents=int(invoice["amount_cents"]),
            reference=reference,
            instructions=_payment_instructions(
                int(invoice["amount_cents"]), reference, _due_at(invoice)
            ),
            extra={"invoice_id": invoice.get("id")},
        )

    def verify_webhook(self, raw_body: bytes, headers: dict[str, str]) -> bool:
        # Offline settlement has no inbound events; refuse rather than accept blindly.
        return False

    def parse_webhook(self, event: dict[str, Any], raw_body: Optional[bytes] = None) -> WebhookResult:
        return WebhookResult(status="unsupported", event_name="manual")

    def customer_portal_url(self, business_id: str) -> Optional[str]:
        return None


def _reference_for(invoice: dict[str, Any]) -> str:
    raw = str(invoice.get("id") or "")
    return f"RX-{raw.replace('-', '')[:10].upper()}" if raw else "RX-PENDING"


def _due_at(invoice: dict[str, Any]) -> datetime:
    value = invoice.get("due_at")
    if isinstance(value, str) and value:
        text = value[:-1] + "+00:00" if value.endswith("Z") else value
        try:
            parsed = datetime.fromisoformat(text)
            return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return _now() + timedelta(days=7)


def list_invoices(business_id: str, limit: int = 20) -> list[dict[str, Any]]:
    try:
        result = get_supabase().table("manual_invoices").select("*").eq(
            "business_id", business_id
        ).order("issued_at", desc=True).limit(limit).execute()
        return result.data or []
    except Exception:
        logger.warning("Unable to list manual invoices for %s", business_id, exc_info=True)
        return []


def mark_invoice_paid(
    invoice_id: str,
    *,
    settled_by: Optional[str] = None,
    payment_method: str = "payoneer",
    external_reference: str = "",
    notes: str = "",
) -> dict[str, Any]:
    """Settle an invoice and extend service.

    A subscription invoice pushes `business_subscriptions.ends_at` forward, which is
    the same field a processor renewal would set - so `entitlement.evaluate` grants
    service through the paid period without knowing money arrived by bank transfer.
    """
    sb = get_supabase()
    found = sb.table("manual_invoices").select("*").eq("id", invoice_id).limit(1).execute()
    if not found.data:
        raise RuntimeError("Invoice not found.")

    invoice = found.data[0]
    if invoice.get("status") == "paid":
        return invoice

    now = _now()
    sb.table("manual_invoices").update({
        "status": "paid",
        "paid_at": now.isoformat(),
        "payment_method": payment_method,
        "external_reference": external_reference or None,
        "settled_by": settled_by,
        "notes": notes or invoice.get("notes"),
    }).eq("id", invoice_id).execute()

    business_id = invoice["business_id"]

    if invoice["kind"] == "onboarding_fee":
        from billing import mark_onboarding_fee_paid

        mark_onboarding_fee_paid(business_id, f"manual:{invoice_id}")
    elif invoice["kind"] == "subscription":
        _extend_subscription(sb, business_id, invoice, now)

    from entitlement import apply_entitlement, evaluate_entitlement, invalidate_entitlement_cache

    invalidate_entitlement_cache(business_id)
    apply_entitlement(evaluate_entitlement(business_id, use_cache=False))
    logger.info("Manual invoice %s settled for %s (%s)", invoice_id, business_id, invoice["kind"])

    return {**invoice, "status": "paid", "paid_at": now.isoformat()}


def _extend_subscription(sb: Any, business_id: str, invoice: dict[str, Any], now: datetime) -> None:
    period_end = invoice.get("period_end")
    if not period_end:
        period_end = (now + timedelta(days=30)).date().isoformat()

    # ends_at is the paid-through date. entitlement treats a non-active status with a
    # future ends_at as still entitled, which is exactly the offline case.
    sb.table("business_subscriptions").upsert({
        "business_id": business_id,
        "plan_id": "receptrix_monthly",
        "provider": PROVIDER_NAME,
        "status": "active",
        "renews_at": f"{period_end}T00:00:00+00:00",
        "ends_at": f"{period_end}T00:00:00+00:00",
        "raw_event_type": "manual_invoice_paid",
        "updated_at": now.isoformat(),
    }, on_conflict="business_id").execute()

    sb.table("business_plans").update({
        "trial_outcome": "converted",
        "service_state": "active",
        "service_state_reason": "manual_invoice_paid",
        "service_state_changed_at": now.isoformat(),
    }).eq("business_id", business_id).execute()
