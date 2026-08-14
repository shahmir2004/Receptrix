-- 021_flexible_plans_trials_lines.sql
--
-- Per-business commercial terms, trial tracking, add-ons, and multi-line support.
--
-- Why: pricing was hardcoded in billing.py keyed off business_type, which cannot
-- express per-client prices, negotiated allowances, onboarding fees, or concessions.
-- Trials did not exist at all. vapi_phone_numbers.business_id was the primary key,
-- which hard-blocked more than one number per business.

-- ---------------------------------------------------------------------------
-- 1. Per-business commercial contract
-- ---------------------------------------------------------------------------
-- pricing_plans stays as a template catalog for pre-filling the sales form.
-- business_plans is authoritative for what a given tenant actually pays.

CREATE TABLE IF NOT EXISTS business_plans (
    business_id                    UUID        PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,

    display_name                   TEXT        NOT NULL DEFAULT 'Receptrix',
    monthly_price_cents            INTEGER     NOT NULL CHECK (monthly_price_cents >= 0),
    currency                       TEXT        NOT NULL DEFAULT 'USD',
    billing_interval               TEXT        NOT NULL DEFAULT 'month'
                                               CHECK (billing_interval IN ('month','year')),

    included_minutes               INTEGER     NOT NULL DEFAULT 1000 CHECK (included_minutes >= 0),
    overage_cents_per_minute       INTEGER     NOT NULL DEFAULT 0    CHECK (overage_cents_per_minute >= 0),
    included_phone_lines           INTEGER     NOT NULL DEFAULT 1    CHECK (included_phone_lines >= 1),
    max_concurrent_calls           INTEGER     NOT NULL DEFAULT 2    CHECK (max_concurrent_calls >= 1),

    -- One-time onboarding / setup fee, with room for negotiated concessions.
    onboarding_fee_cents           INTEGER     NOT NULL DEFAULT 0 CHECK (onboarding_fee_cents >= 0),
    onboarding_discount_cents      INTEGER     NOT NULL DEFAULT 0 CHECK (onboarding_discount_cents >= 0),
    onboarding_fee_status          TEXT        NOT NULL DEFAULT 'not_required'
                                               CHECK (onboarding_fee_status IN
                                                   ('not_required','due','paid','waived','refunded')),
    onboarding_fee_paid_at         TIMESTAMPTZ,
    onboarding_order_id            TEXT,
    concession_note                TEXT,

    -- Trial. trial_started_at is set when the phone line is first verified by a real
    -- inbound call, NOT at signup: number setup is never same-day, and starting the
    -- clock at signup burns the trial on configuration.
    trial_days                     INTEGER     NOT NULL DEFAULT 0 CHECK (trial_days >= 0),
    trial_started_at               TIMESTAMPTZ,
    trial_ends_at                  TIMESTAMPTZ,
    trial_outcome                  TEXT        NOT NULL DEFAULT 'none'
                                               CHECK (trial_outcome IN
                                                   ('none','running','converted','expired','cancelled')),

    -- Provider linkage. NULL provider_variant_id means "use custom_price checkout".
    -- Populating it later enables Lemon Squeezy usage-based overage without a
    -- further migration.
    provider                       TEXT        NOT NULL DEFAULT 'lemonsqueezy',
    provider_variant_id            TEXT,
    provider_onboarding_variant_id TEXT,

    -- The single authoritative operational switch. businesses.voice_features_enabled,
    -- businesses.billing_status and vapi_phone_numbers.status all become projections
    -- of this value.
    service_state                  TEXT        NOT NULL DEFAULT 'setup'
                                               CHECK (service_state IN
                                                   ('setup','trialing','active','degraded','suspended','cancelled')),
    service_state_reason           TEXT,
    service_state_changed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    grace_period_days              INTEGER     NOT NULL DEFAULT 3 CHECK (grace_period_days >= 0),

    internal_notes                 TEXT,
    created_at                     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_plans_discount_within_fee
        CHECK (onboarding_discount_cents <= onboarding_fee_cents)
);

DROP TRIGGER IF EXISTS business_plans_updated_at ON business_plans;
CREATE TRIGGER business_plans_updated_at
    BEFORE UPDATE ON business_plans
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_business_plans_trial_ends_at
    ON business_plans (trial_ends_at)
    WHERE trial_outcome = 'running';

CREATE INDEX IF NOT EXISTS idx_business_plans_service_state
    ON business_plans (service_state);

-- ---------------------------------------------------------------------------
-- 2. Per-business add-ons
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS business_addons (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id         UUID        NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    addon_key           TEXT        NOT NULL
                                    CHECK (addon_key IN
                                        ('hipaa','extra_phone_line','extra_minutes',
                                         'after_hours','multilingual','custom')),
    enabled             BOOLEAN     NOT NULL DEFAULT FALSE,
    quantity            INTEGER     NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    price_cents         INTEGER     NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
    billing_interval    TEXT        NOT NULL DEFAULT 'month'
                                    CHECK (billing_interval IN ('month','year','one_time')),
    provider_variant_id TEXT,
    metadata            JSONB       NOT NULL DEFAULT '{}'::JSONB,
    activated_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (business_id, addon_key)
);

DROP TRIGGER IF EXISTS business_addons_updated_at ON business_addons;
CREATE TRIGGER business_addons_updated_at
    BEFORE UPDATE ON business_addons
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- HIPAA is now an add-on, not a default. 017 shipped hipaa_mode DEFAULT TRUE, which
-- asserted a compliance posture we do not have a BAA for.
ALTER TABLE businesses ALTER COLUMN hipaa_mode SET DEFAULT FALSE;

UPDATE businesses
   SET hipaa_mode = FALSE
 WHERE hipaa_mode
   AND id NOT IN (
       SELECT business_id FROM business_addons WHERE addon_key = 'hipaa' AND enabled
   );

-- ---------------------------------------------------------------------------
-- 3. Multiple phone lines per business
-- ---------------------------------------------------------------------------

ALTER TABLE vapi_phone_numbers
    ADD COLUMN IF NOT EXISTS id UUID NOT NULL DEFAULT gen_random_uuid(),
    ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS connection_mode TEXT NOT NULL DEFAULT 'vapi_managed'
        CHECK (connection_mode IN ('vapi_managed','byo_sip','forwarding')),
    ADD COLUMN IF NOT EXISTS label TEXT,
    -- BYO SIP: references only. The SIP password is never stored here; it transits
    -- to Vapi once and lives in Vapi's credential store. There is no KMS in this
    -- stack and the backend uses the service-role key, so RLS would not protect it.
    ADD COLUMN IF NOT EXISTS vapi_credential_id TEXT,
    ADD COLUMN IF NOT EXISTS sip_gateway_host TEXT,
    ADD COLUMN IF NOT EXISTS sip_auth_mode TEXT
        CHECK (sip_auth_mode IS NULL OR sip_auth_mode IN ('ip_allowlist','digest_register')),
    ADD COLUMN IF NOT EXISTS sip_credential_rotated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS carrier_name TEXT,
    -- Forwarding fallback: the practice's published number stays with their carrier
    -- and forwards to the Vapi DID held in phone_number.
    ADD COLUMN IF NOT EXISTS forwarded_from_e164 TEXT,
    ADD COLUMN IF NOT EXISTS forwarding_type TEXT
        CHECK (forwarding_type IS NULL OR forwarding_type IN ('unconditional','busy_no_answer','after_hours')),
    ADD COLUMN IF NOT EXISTS forwarding_configured_at TIMESTAMPTZ,
    -- Verification handshake, shared by all three connection modes.
    ADD COLUMN IF NOT EXISTS verification_state TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_state IN ('pending','awaiting_test_call','verified','failed')),
    ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_inbound_call_at TIMESTAMPTZ,
    -- Lets us detect a changed SERVER_URL and repoint provisioned Vapi tools.
    ADD COLUMN IF NOT EXISTS tools_server_url TEXT;

-- Swap the primary key from business_id to id so a business can hold many lines.
ALTER TABLE vapi_phone_numbers DROP CONSTRAINT IF EXISTS vapi_phone_numbers_pkey;
ALTER TABLE vapi_phone_numbers ADD PRIMARY KEY (id);

CREATE INDEX IF NOT EXISTS idx_vapi_phone_numbers_business_id
    ON vapi_phone_numbers (business_id);

-- Exactly one primary line per business. Every pre-existing row is that business's
-- only row, so this is satisfied on day one.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vapi_phone_numbers_one_primary
    ON vapi_phone_numbers (business_id) WHERE is_primary;

-- An assistant is now shared across a business's lines, so it is no longer unique.
DROP INDEX IF EXISTS idx_vapi_phone_numbers_assistant_id;
CREATE INDEX IF NOT EXISTS idx_vapi_phone_numbers_assistant_id
    ON vapi_phone_numbers (vapi_assistant_id);

UPDATE vapi_phone_numbers
   SET is_primary = TRUE,
       connection_mode = COALESCE(connection_mode, 'vapi_managed'),
       verification_state = CASE WHEN status = 'active' THEN 'verified' ELSE 'pending' END,
       verified_at = CASE WHEN status = 'active' THEN COALESCE(verified_at, updated_at) ELSE verified_at END;

ALTER TABLE vapi_phone_numbers ALTER COLUMN hipaa_enabled SET DEFAULT FALSE;
UPDATE vapi_phone_numbers SET hipaa_enabled = FALSE;

-- ---------------------------------------------------------------------------
-- 4. Non-vapi number providers
-- ---------------------------------------------------------------------------
-- CLAUDE.md's "do not reintroduce alternate telephony providers" rule is
-- deliberately relaxed here: Vapi remains the only voice/AI provider, but a
-- customer's own number may now reach it via their carrier's SIP trunk or by
-- forwarding. Both still terminate on Vapi.

ALTER TABLE phone_number_mappings
    DROP CONSTRAINT IF EXISTS phone_number_mappings_provider_check;

ALTER TABLE phone_number_mappings
    ADD CONSTRAINT phone_number_mappings_provider_check
    CHECK (provider IN ('vapi','byo_sip','forwarding','twilio','telnyx'));

ALTER TABLE phone_number_mappings
    ADD COLUMN IF NOT EXISTS line_id UUID REFERENCES vapi_phone_numbers(id) ON DELETE CASCADE;

-- ---------------------------------------------------------------------------
-- 5. Billing hygiene
-- ---------------------------------------------------------------------------

-- business_plans is authoritative for terms; the catalog FK only blocked per-client
-- plan naming.
ALTER TABLE business_subscriptions
    DROP CONSTRAINT IF EXISTS business_subscriptions_plan_id_fkey;

-- Lets the Lemon Squeezy webhook resolve a tenant when meta.custom_data is absent,
-- which it is on every renewal, cancellation and payment failure.
CREATE UNIQUE INDEX IF NOT EXISTS idx_business_subscriptions_provider_sub_id
    ON business_subscriptions (provider_subscription_id)
    WHERE provider_subscription_id IS NOT NULL AND provider_subscription_id <> '';

CREATE INDEX IF NOT EXISTS idx_business_subscriptions_provider_customer_id
    ON business_subscriptions (provider_customer_id)
    WHERE provider_customer_id IS NOT NULL AND provider_customer_id <> '';

-- Webhook idempotency. provider_event_id is not per-delivery unique (it holds the
-- webhook config id or the subscription id), so dedupe on a body hash instead.
-- billing_events.business_id is already nullable, which is what lets us record an
-- unresolvable event instead of 400ing and making Lemon Squeezy retry forever.
ALTER TABLE billing_events ADD COLUMN IF NOT EXISTS event_signature TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_events_signature
    ON billing_events (provider, event_signature)
    WHERE event_signature IS NOT NULL;

-- Usage metering idempotency: Vapi redelivers end-of-call-report.
ALTER TABLE call_logs ADD COLUMN IF NOT EXISTS usage_counted_at TIMESTAMPTZ;

-- Allowances come from business_plans, never a hardcoded 500.
ALTER TABLE voice_usage_periods ALTER COLUMN included_minutes DROP DEFAULT;
ALTER TABLE voice_usage_periods
    ADD COLUMN IF NOT EXISTS overage_cents_per_minute INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS billed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS provider_usage_record_id TEXT;

-- ---------------------------------------------------------------------------
-- 6. RLS
-- ---------------------------------------------------------------------------
-- Members may read their commercial terms. Only the service role may write them:
-- a tenant owner must never be able to set their own price or extend their own trial.

ALTER TABLE business_plans  ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_addons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "business_plans: members select" ON business_plans;
CREATE POLICY "business_plans: members select"
    ON business_plans FOR SELECT USING (auth_is_member_of(business_id));

DROP POLICY IF EXISTS "business_addons: members select" ON business_addons;
CREATE POLICY "business_addons: members select"
    ON business_addons FOR SELECT USING (auth_is_member_of(business_id));

-- 017 gave owners/admins FOR ALL on vapi_phone_numbers, which let a tenant admin
-- holding an anon-key session flip their own hipaa_enabled and status.
-- Name must match 017 exactly ("owner/admin manage", with the slash) or the drop
-- silently no-ops and the permissive policy survives.
DROP POLICY IF EXISTS "vapi_phone_numbers: owner/admin manage" ON vapi_phone_numbers;
DROP POLICY IF EXISTS "vapi_phone_numbers: members select" ON vapi_phone_numbers;
CREATE POLICY "vapi_phone_numbers: members select"
    ON vapi_phone_numbers FOR SELECT USING (auth_is_member_of(business_id));
