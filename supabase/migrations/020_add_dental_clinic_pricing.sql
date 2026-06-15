-- 020_add_dental_clinic_pricing.sql
-- Add a dedicated Dental Clinic plan at $399.99/month. The dental_clinic business
-- type is already allowed by the businesses_business_type_check constraint
-- (migration 018), so no constraint change is needed here.

INSERT INTO pricing_plans (
    id,
    name,
    business_type,
    price_cents,
    currency,
    interval,
    included_vapi_numbers,
    included_voice_minutes
) VALUES
    (
        'dental_clinic_monthly',
        'Dental Clinic',
        'dental_clinic',
        39999,
        'USD',
        'month',
        1,
        500
    )
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    business_type = EXCLUDED.business_type,
    price_cents = EXCLUDED.price_cents,
    included_vapi_numbers = EXCLUDED.included_vapi_numbers,
    included_voice_minutes = EXCLUDED.included_voice_minutes,
    is_active = TRUE,
    updated_at = NOW();
