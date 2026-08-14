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
