-- 019_demo_dental_business.sql
-- Rework the landing-page demo business into "Bright Smile Dental", a US dental
-- office. The live demo agent resolves this business by id and reads its services,
-- hours, and contact info live, so the demo books real dental appointments.
-- IDEMPOTENT: safe to run multiple times.

DO $$
DECLARE
    v_business_id UUID := '00000000-0000-0000-0000-000000000001';
BEGIN

    -- ── 1. Rebrand the demo business as Bright Smile Dental ─────────────────
    UPDATE businesses
    SET
        name             = 'Bright Smile Dental',
        business_type    = 'dental_clinic',
        phone            = '+1 415 555 0147',
        email            = 'frontdesk@brightsmiledental.com',
        address          = '123 Market Street, San Francisco, CA 94103',
        timezone         = 'America/Los_Angeles',
        greeting_message = 'Thanks for calling Bright Smile Dental! How can I help you today?',
        working_hours    = '{
            "monday":    "8:00 AM - 5:00 PM",
            "tuesday":   "8:00 AM - 5:00 PM",
            "wednesday": "8:00 AM - 5:00 PM",
            "thursday":  "8:00 AM - 5:00 PM",
            "friday":    "8:00 AM - 2:00 PM",
            "saturday":  "Closed",
            "sunday":    "Closed"
        }'::JSONB
    WHERE id = v_business_id;

    -- ── 2. Replace demo services with dental services (USD) ─────────────────
    DELETE FROM services WHERE business_id = v_business_id;

    INSERT INTO services (business_id, name, price, duration, description)
    VALUES
        (v_business_id, 'New Patient Exam & X-rays',  95.00,  60, 'Comprehensive first-visit exam with digital X-rays'),
        (v_business_id, 'Routine Cleaning & Checkup', 120.00, 45, 'Standard hygiene cleaning and dental checkup'),
        (v_business_id, 'Teeth Whitening',            299.00, 60, 'In-office professional teeth whitening'),
        (v_business_id, 'Tooth Filling',              185.00, 45, 'Tooth-colored composite filling'),
        (v_business_id, 'Emergency Toothache Visit',  85.00,  30, 'Same-day urgent visit for tooth pain')
    ON CONFLICT (business_id, name) DO NOTHING;

END $$;
