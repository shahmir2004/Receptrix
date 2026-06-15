-- 010_seed_demo_business.sql
-- Minimal bootstrap seed: one business, one owner profile, three services.
-- Values taken directly from business_config.json.
-- This seed is IDEMPOTENT: safe to run multiple times (ON CONFLICT DO NOTHING on all inserts).
--
-- IMPORTANT: Before running this seed:
--   1. Create the owner user in Supabase Auth (dashboard or `supabase auth admin create-user`)
--   2. Copy the returned user UUID and replace the v_owner_id value below
--   3. Replace business details with real values for production

DO $$
DECLARE
    v_business_id   UUID := '00000000-0000-0000-0000-000000000001';
    v_owner_id      UUID := '00000000-0000-0000-0000-000000000002';  -- REPLACE with real auth.users.id
BEGIN

    -- ── 1. Insert the demo business (Bright Smile Dental) ───────────────────
    INSERT INTO businesses (
        id,
        name,
        business_type,
        phone,
        email,
        address,
        timezone,
        greeting_message,
        working_hours
    )
    VALUES (
        v_business_id,
        'Bright Smile Dental',
        'dental_clinic',
        '+1 415 555 0147',
        'frontdesk@brightsmiledental.com',
        '123 Market Street, San Francisco, CA 94103',
        'America/Los_Angeles',
        'Thanks for calling Bright Smile Dental! How can I help you today?',
        '{
            "monday":    "8:00 AM - 5:00 PM",
            "tuesday":   "8:00 AM - 5:00 PM",
            "wednesday": "8:00 AM - 5:00 PM",
            "thursday":  "8:00 AM - 5:00 PM",
            "friday":    "8:00 AM - 2:00 PM",
            "saturday":  "Closed",
            "sunday":    "Closed"
        }'::JSONB
    )
    ON CONFLICT (id) DO NOTHING;

    -- ── 2. Insert the owner profile ──────────────────────────────────────────
    -- NOTE: v_owner_id MUST exist in auth.users before this runs.
    INSERT INTO profiles (id, email, full_name)
    VALUES (v_owner_id, 'owner@yourbusiness.pk', 'Business Owner')
    ON CONFLICT (id) DO NOTHING;

    -- ── 3. Assign owner role to the business ────────────────────────────────
    INSERT INTO business_memberships (user_id, business_id, role)
    VALUES (v_owner_id, v_business_id, 'owner')
    ON CONFLICT (user_id, business_id) DO NOTHING;

    -- ── 4. Insert the default dental services (USD) ─────────────────────────
    INSERT INTO services (business_id, name, price, duration, description)
    VALUES
        (v_business_id, 'New Patient Exam & X-rays',  95.00,  60, 'Comprehensive first-visit exam with digital X-rays'),
        (v_business_id, 'Routine Cleaning & Checkup', 120.00, 45, 'Standard hygiene cleaning and dental checkup'),
        (v_business_id, 'Teeth Whitening',            299.00, 60, 'In-office professional teeth whitening'),
        (v_business_id, 'Tooth Filling',              185.00, 45, 'Tooth-colored composite filling'),
        (v_business_id, 'Emergency Toothache Visit',  85.00,  30, 'Same-day urgent visit for tooth pain')
    ON CONFLICT (business_id, name) DO NOTHING;

END $$;
