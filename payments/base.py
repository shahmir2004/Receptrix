"""Payment provider interface.

Everything about *what* a tenant owes and *whether they are entitled to service*
lives outside this package - in `business_plans`, `billing.py` and `entitlement.py`.
A provider only answers two questions:

  1. How does this customer pay?  -> start_subscription / start_onboarding_fee
  2. Did a payment happen?        -> verify_webhook / parse_webhook

Keeping that seam narrow is deliberate. Merchant-of-record approval is gated on
company jurisdiction, not on anything about the product, so the settlement route has
to be swappable without touching entitlement, usage metering or the dashboard.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Optional, Protocol, runtime_checkable


@dataclass(frozen=True)
class CheckoutSession:
    """How the customer is meant to pay.

    A hosted provider returns a `checkout_url`. An offline provider returns
    `instructions` describing where to send the money. The UI renders whichever is
    present, so neither path is a special case in the frontend.
    """
    kind: str                      # 'subscription' | 'onboarding_fee'
    provider: str
    amount_cents: int
    currency: str = "USD"
    checkout_url: Optional[str] = None
    reference: Optional[str] = None       # invoice id / checkout id, for reconciliation
    instructions: Optional[dict[str, Any]] = None
    extra: dict[str, Any] = field(default_factory=dict)

    @property
    def is_hosted(self) -> bool:
        return bool(self.checkout_url)

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "kind": self.kind,
            "provider": self.provider,
            "amount_cents": self.amount_cents,
            "currency": self.currency,
            "is_hosted": self.is_hosted,
        }
        if self.checkout_url:
            payload["checkout_url"] = self.checkout_url
        if self.reference:
            payload["reference"] = self.reference
        if self.instructions:
            payload["instructions"] = self.instructions
        payload.update(self.extra)
        return payload


@dataclass(frozen=True)
class WebhookResult:
    """Normalised outcome of an inbound provider event."""
    business_id: Optional[str] = None
    status: str = "ignored"
    event_name: str = "unknown"
    kind: str = "subscription"          # 'subscription' | 'onboarding_fee'
    duplicate: bool = False
    resolved_by: str = "unresolved"
    # Subscription fields, when the event carries them.
    provider_subscription_id: Optional[str] = None
    provider_customer_id: Optional[str] = None
    renews_at: Optional[str] = None
    ends_at: Optional[str] = None
    customer_portal_url: Optional[str] = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "business_id": self.business_id,
            "status": self.status,
            "event_name": self.event_name,
            "kind": self.kind,
            "duplicate": self.duplicate,
            "resolved_by": self.resolved_by,
        }


class ProviderNotConfigured(RuntimeError):
    """Raised when a provider is selected but its credentials are missing."""


@runtime_checkable
class PaymentProvider(Protocol):
    """Contract every settlement route implements."""

    name: str
    #: False means "no hosted card form" - the UI shows payment instructions instead.
    supports_hosted_checkout: bool
    #: False means inbound webhooks are not part of this route.
    supports_webhooks: bool

    async def start_subscription(self, business_id: str, user_email: str = "") -> CheckoutSession:
        ...

    async def start_onboarding_fee(self, business_id: str, user_email: str = "") -> CheckoutSession:
        ...

    def verify_webhook(self, raw_body: bytes, headers: dict[str, str]) -> bool:
        ...

    def parse_webhook(self, event: dict[str, Any], raw_body: Optional[bytes] = None) -> WebhookResult:
        ...

    def customer_portal_url(self, business_id: str) -> Optional[str]:
        ...
