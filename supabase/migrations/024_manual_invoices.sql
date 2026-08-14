-- 024_manual_invoices.sql
--
-- Offline invoicing (Payoneer, Wise, bank transfer).
--
-- Why: card processing is blocked on merchant-of-record approval, which is gated on
-- company jurisdiction rather than on anything about the product. Revenue must not
-- wait for it. This records invoices raised and settled outside any processor, with
-- the same audit trail a webhook would have produced, so entitlement resolution does
-- not care which path the money took.

CREATE TABLE IF NOT EXISTS manual_invoices (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id      UUID        NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,

    kind             TEXT        NOT NULL
                                 CHECK (kind IN ('subscription','onboarding_fee','overage','other')),
    amount_cents     INTEGER     NOT NULL CHECK (amount_cents >= 0),
    currency         TEXT        NOT NULL DEFAULT 'USD',
    description      TEXT        NOT NULL DEFAULT '',

    -- Period this invoice covers. Null for one-time charges.
    period_start     DATE,
    period_end       DATE,

    status           TEXT        NOT NULL DEFAULT 'issued'
                                 CHECK (status IN ('draft','issued','paid','void','refunded')),
    payment_method   TEXT        CHECK (payment_method IS NULL OR payment_method IN
                                     ('payoneer','wise','bank_transfer','paypal','cash','other')),
    -- Payoneer request id / bank reference. Free text; how we reconcile.
    external_reference TEXT,

    issued_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_at           TIMESTAMPTZ,
    paid_at          TIMESTAMPTZ,
    -- Who marked it paid. Manual settlement has no webhook to trust, so the actor
    -- is recorded.
    settled_by       UUID        REFERENCES profiles(id) ON DELETE SET NULL,
    notes            TEXT,

    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT manual_invoices_paid_needs_timestamp
        CHECK (status <> 'paid' OR paid_at IS NOT NULL)
);

DROP TRIGGER IF EXISTS manual_invoices_updated_at ON manual_invoices;
CREATE TRIGGER manual_invoices_updated_at
    BEFORE UPDATE ON manual_invoices
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_manual_invoices_business_id
    ON manual_invoices (business_id, issued_at DESC);

CREATE INDEX IF NOT EXISTS idx_manual_invoices_open
    ON manual_invoices (business_id) WHERE status = 'issued';

-- Which provider settled a business. Lets one deployment run offline invoicing for
-- an early client and hosted checkout for later ones, without a redeploy.
ALTER TABLE business_plans
    ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'manual'
        CHECK (payment_provider IN ('manual','lemonsqueezy','stripe','paddle','polar'));

-- Paid-through date for offline subscriptions. entitlement.py already honours
-- business_subscriptions.ends_at, so a manual invoice extends service the same way a
-- processor renewal would.
COMMENT ON COLUMN business_plans.payment_provider IS
    'Settlement route for this tenant. "manual" means invoices are raised and paid outside any processor.';

-- Providers that expose a self-serve portal (payment method, cancellation) hand us
-- a URL on the subscription object. Storing it means we surface theirs rather than
-- reimplementing a billing portal per provider.
ALTER TABLE business_subscriptions
    ADD COLUMN IF NOT EXISTS customer_portal_url TEXT;

ALTER TABLE manual_invoices ENABLE ROW LEVEL SECURITY;

-- Members may read their own invoices. Only the service role writes them: a tenant
-- must never be able to mark their own invoice paid.
DROP POLICY IF EXISTS "manual_invoices: members select" ON manual_invoices;
CREATE POLICY "manual_invoices: members select"
    ON manual_invoices FOR SELECT USING (auth_is_member_of(business_id));
