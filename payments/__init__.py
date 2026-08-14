"""Settlement routes.

`get_provider(business_id)` resolves per tenant, so one deployment can invoice an
early customer offline while later ones pay by card, with no redeploy. The global
PAYMENT_PROVIDER env var is only the default for tenants with no plan row.
"""
from __future__ import annotations

import os
from typing import Optional

from logging_config import get_logger

from .base import CheckoutSession, PaymentProvider, ProviderNotConfigured, WebhookResult

logger = get_logger(__name__)

_DEFAULT_PROVIDER = "manual"


def _build(name: str) -> PaymentProvider:
    normalized = (name or "").strip().lower() or _DEFAULT_PROVIDER
    if normalized == "lemonsqueezy":
        from .lemonsqueezy import LemonSqueezyProvider

        return LemonSqueezyProvider()
    if normalized != _DEFAULT_PROVIDER:
        # An unknown or not-yet-implemented provider must not silently fall through
        # to a working card flow, and must not crash a running tenant either.
        logger.warning("Unknown payment provider %r; falling back to manual invoicing", normalized)
    from .manual import ManualProvider

    return ManualProvider()


def default_provider_name() -> str:
    return os.getenv("PAYMENT_PROVIDER", _DEFAULT_PROVIDER).strip().lower() or _DEFAULT_PROVIDER


def provider_name_for(business_id: Optional[str]) -> str:
    """Which route settles this tenant. Per-business, falling back to the env default."""
    if not business_id:
        return default_provider_name()
    try:
        from supabase_client import get_supabase

        result = get_supabase().table("business_plans").select("payment_provider").eq(
            "business_id", business_id
        ).limit(1).execute()
        if result.data and result.data[0].get("payment_provider"):
            return str(result.data[0]["payment_provider"]).strip().lower()
    except Exception:
        logger.warning("Unable to read payment_provider for %s", business_id, exc_info=True)
    return default_provider_name()


def get_provider(business_id: Optional[str] = None) -> PaymentProvider:
    return _build(provider_name_for(business_id))


def get_provider_by_name(name: str) -> PaymentProvider:
    """Used by the webhook route, which knows the provider from the URL, not a tenant."""
    return _build(name)


__all__ = [
    "CheckoutSession",
    "PaymentProvider",
    "ProviderNotConfigured",
    "WebhookResult",
    "default_provider_name",
    "get_provider",
    "get_provider_by_name",
    "provider_name_for",
]
