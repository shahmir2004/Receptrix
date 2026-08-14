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
