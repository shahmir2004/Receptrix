-- ============================================================================
-- Receptrix: combined migrations 021 + 022 + 023 + 024
-- Generated for one-shot execution in the Supabase SQL Editor.
--
-- Run this whole file as a single script. It is idempotent where practical
-- (IF NOT EXISTS / DROP ... IF EXISTS), but the vapi_phone_numbers primary-key
-- swap in section 021.3 is NOT - do not run that section twice.
--
-- Take a database backup first. Verify afterwards with the checks at the end.
-- ============================================================================


-- >>>>>>>>>>>>>>>>>>>> BEGIN 021_flexible_plans_trials_lines.sql <<<<<<<<<<<<<<<<<<<<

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

-- >>>>>>>>>>>>>>>>>>>> END 021_flexible_plans_trials_lines.sql <<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>> BEGIN 022_usage_rpc.sql <<<<<<<<<<<<<<<<<<<<

-- 022_usage_rpc.sql
--
-- Atomic voice-usage accumulation.
--
-- Why an RPC: supabase-py cannot express `used_seconds = used_seconds + n`. A
-- read-modify-write in Python drops calls whenever two end-of-call reports land
-- together, which they routinely do. The call_logs idempotency stamp is folded into
-- the same statement so a Vapi redelivery cannot double-count a call.

CREATE OR REPLACE FUNCTION increment_voice_usage(
    p_business_id       UUID,
    p_call_sid          TEXT,
    p_seconds           INTEGER,
    p_period_start      DATE,
    p_period_end        DATE,
    p_included_minutes  INTEGER,
    p_overage_cents     INTEGER
) RETURNS voice_usage_periods
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_claimed BOOLEAN := FALSE;
    v_result  voice_usage_periods;
BEGIN
    -- Claim this call for metering. Only the first close of a given call_sid wins;
    -- redeliveries update nothing. Matched on call_sid alone, which carries a global
    -- UNIQUE constraint - call_logs.business_id is nullable, so including it here
    -- would let a null-tenant row escape deduplication.
    IF p_call_sid IS NOT NULL AND p_call_sid <> '' THEN
        UPDATE call_logs
           SET usage_counted_at = NOW()
         WHERE call_sid = p_call_sid
           AND usage_counted_at IS NULL;
        v_claimed := FOUND;

        IF NOT v_claimed THEN
            -- Either already metered, or no log row exists (the status-update that
            -- creates it can be missed). Absent a row we still count the minutes -
            -- losing real usage is worse than a rare double-count.
            SELECT NOT EXISTS (SELECT 1 FROM call_logs WHERE call_sid = p_call_sid)
              INTO v_claimed;
        END IF;
    ELSE
        -- No call id to dedupe on; count it rather than silently lose the minutes.
        v_claimed := TRUE;
    END IF;

    IF v_claimed THEN
        INSERT INTO voice_usage_periods (
            business_id, period_start, period_end,
            included_minutes, overage_cents_per_minute, used_seconds
        ) VALUES (
            p_business_id, p_period_start, p_period_end,
            p_included_minutes, p_overage_cents, GREATEST(COALESCE(p_seconds, 0), 0)
        )
        ON CONFLICT (business_id, period_start) DO UPDATE
           SET used_seconds             = voice_usage_periods.used_seconds
                                          + GREATEST(COALESCE(p_seconds, 0), 0),
               included_minutes         = EXCLUDED.included_minutes,
               overage_cents_per_minute = EXCLUDED.overage_cents_per_minute,
               updated_at               = NOW()
        RETURNING * INTO v_result;
    ELSE
        SELECT * INTO v_result
          FROM voice_usage_periods
         WHERE business_id = p_business_id
           AND period_start = p_period_start;
    END IF;

    -- Soft warning at the allowance. Deliberately does NOT cap: cutting a dental
    -- practice's published line mid-day is a support call, not an automated action.
    IF v_result.id IS NOT NULL
       AND v_result.warning_sent_at IS NULL
       AND v_result.included_minutes > 0
       AND v_result.used_seconds >= v_result.included_minutes * 60 THEN
        UPDATE voice_usage_periods
           SET warning_sent_at = NOW()
         WHERE id = v_result.id
        RETURNING * INTO v_result;
    END IF;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION increment_voice_usage(UUID, TEXT, INTEGER, DATE, DATE, INTEGER, INTEGER)
    FROM PUBLIC, anon, authenticated;

-- >>>>>>>>>>>>>>>>>>>> END 022_usage_rpc.sql <<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>> BEGIN 023_demo_call_budget.sql <<<<<<<<<<<<<<<<<<<<

-- 023_demo_call_budget.sql
--
-- Spend controls for the public, unauthenticated POST /demo/call endpoint.
--
-- Why: that endpoint places a real outbound PSTN call to any number the caller
-- supplies, gated only by a 3/minute per-IP rate limit and a client-supplied
-- `consent: true` boolean. Rotating IPs turns it into a toll-fraud amplifier billed
-- to our Vapi account - and a suspended Vapi account takes paying customers' lines
-- down with it. A per-IP limit cannot bound total spend; only a server-side counter can.

CREATE TABLE IF NOT EXISTS demo_call_budget (
    day           DATE        PRIMARY KEY,
    calls_started INTEGER     NOT NULL DEFAULT 0 CHECK (calls_started >= 0),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS demo_call_attempts (
    phone_e164   TEXT        PRIMARY KEY,
    last_call_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    call_count   INTEGER     NOT NULL DEFAULT 1 CHECK (call_count >= 0)
);

CREATE INDEX IF NOT EXISTS idx_demo_call_attempts_last_call_at
    ON demo_call_attempts (last_call_at);

-- Atomically claim one demo call. Returns 'ok', 'daily_limit' or 'cooldown'.
-- Both checks and the increment happen in one statement each so concurrent
-- requests cannot race past the cap.
CREATE OR REPLACE FUNCTION claim_demo_call_slot(
    p_phone            TEXT,
    p_daily_limit      INTEGER,
    p_cooldown_minutes INTEGER
) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_today   DATE := (NOW() AT TIME ZONE 'UTC')::DATE;
    v_started INTEGER;
    v_last    TIMESTAMPTZ;
BEGIN
    IF p_phone IS NULL OR p_phone = '' THEN
        RETURN 'cooldown';
    END IF;

    SELECT last_call_at INTO v_last FROM demo_call_attempts WHERE phone_e164 = p_phone;
    IF v_last IS NOT NULL AND v_last > NOW() - MAKE_INTERVAL(mins => p_cooldown_minutes) THEN
        RETURN 'cooldown';
    END IF;

    INSERT INTO demo_call_budget (day, calls_started)
    VALUES (v_today, 1)
    ON CONFLICT (day) DO UPDATE
       SET calls_started = demo_call_budget.calls_started + 1,
           updated_at    = NOW()
     WHERE demo_call_budget.calls_started < p_daily_limit
    RETURNING calls_started INTO v_started;

    IF v_started IS NULL THEN
        RETURN 'daily_limit';
    END IF;

    INSERT INTO demo_call_attempts (phone_e164, last_call_at, call_count)
    VALUES (p_phone, NOW(), 1)
    ON CONFLICT (phone_e164) DO UPDATE
       SET last_call_at = NOW(),
           call_count   = demo_call_attempts.call_count + 1;

    RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION claim_demo_call_slot(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;

ALTER TABLE demo_call_budget   ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_call_attempts ENABLE ROW LEVEL SECURITY;
-- No policies: service role only. Demo spend state is never tenant-readable.

-- >>>>>>>>>>>>>>>>>>>> END 023_demo_call_budget.sql <<<<<<<<<<<<<<<<<<<<



-- >>>>>>>>>>>>>>>>>>>> BEGIN 024_manual_invoices.sql <<<<<<<<<<<<<<<<<<<<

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

-- >>>>>>>>>>>>>>>>>>>> END 024_manual_invoices.sql <<<<<<<<<<<<<<<<<<<<

-- ============================================================================
-- POST-APPLY VERIFICATION
-- Run these after the script above. Every one should return the expected result.
-- ============================================================================

-- 1. New tables exist.
SELECT table_name FROM information_schema.tables
 WHERE table_schema = 'public'
   AND table_name IN ('business_plans','business_addons','demo_call_budget','demo_call_attempts')
 ORDER BY table_name;                      -- expect 4 rows

-- 2. vapi_phone_numbers primary key is now `id`, not `business_id`.
SELECT a.attname AS pk_column
  FROM pg_index i
  JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
 WHERE i.indrelid = 'vapi_phone_numbers'::regclass AND i.indisprimary;   -- expect: id

-- 3. Every existing line survived and is flagged primary + carries a mode.
SELECT business_id, is_primary, connection_mode, verification_state, hipaa_enabled
  FROM vapi_phone_numbers ORDER BY business_id;

-- 4. No business ended up with two primary lines.
SELECT business_id, COUNT(*) FROM vapi_phone_numbers
 WHERE is_primary GROUP BY business_id HAVING COUNT(*) > 1;              -- expect 0 rows

-- 5. HIPAA now defaults off.
SELECT COUNT(*) FILTER (WHERE hipaa_mode) AS hipaa_on,
       COUNT(*)                          AS total
  FROM businesses;                                                       -- expect hipaa_on = 0

-- 6. The permissive owner/admin write policy on vapi_phone_numbers is gone.
SELECT policyname, cmd FROM pg_policies
 WHERE tablename = 'vapi_phone_numbers';        -- expect only a SELECT policy

-- 7. RPCs are installed.
SELECT proname FROM pg_proc
 WHERE proname IN ('increment_voice_usage','claim_demo_call_slot') ORDER BY proname;  -- expect 2

-- ============================================================================
-- CLIENT 1 SEED - dental & orthodontics
-- Replace <CLIENT-BUSINESS-UUID> with the real id, then run.
-- $599/month, 2,500 included minutes, $400 one-time onboarding, 3-day trial.
-- The trial clock is NOT started here: it starts on the first verified inbound
-- call, via the webhook handshake.
-- ============================================================================

-- INSERT INTO business_plans (
--     business_id, display_name,
--     monthly_price_cents, included_minutes, overage_cents_per_minute,
--     included_phone_lines, max_concurrent_calls,
--     onboarding_fee_cents, onboarding_fee_status,
--     trial_days, grace_period_days, service_state
-- ) VALUES (
--     '<CLIENT-BUSINESS-UUID>', 'Receptrix Dental - Practice Plan',
--     59900, 2500, 40,
--     1, 4,
--     40000, 'due',
--     3, 3, 'setup'
-- ) ON CONFLICT (business_id) DO UPDATE SET
--     monthly_price_cents      = EXCLUDED.monthly_price_cents,
--     included_minutes         = EXCLUDED.included_minutes,
--     overage_cents_per_minute = EXCLUDED.overage_cents_per_minute,
--     onboarding_fee_cents     = EXCLUDED.onboarding_fee_cents,
--     trial_days               = EXCLUDED.trial_days;

-- HIPAA stays OFF for this client (sold later as an add-on). To enable it:
-- INSERT INTO business_addons (business_id, addon_key, enabled, price_cents, activated_at)
-- VALUES ('<CLIENT-BUSINESS-UUID>', 'hipaa', TRUE, 0, NOW())
-- ON CONFLICT (business_id, addon_key) DO UPDATE SET enabled = TRUE;
-- UPDATE businesses SET hipaa_mode = TRUE WHERE id = '<CLIENT-BUSINESS-UUID>';
