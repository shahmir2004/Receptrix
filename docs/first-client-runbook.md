# First Client Runbook — offline billing, dental practice

Operational script for onboarding a paying client end to end, and for rehearsing it
with a test business first. Written for the **manual / Payoneer** settlement route;
the same script works unchanged once a card provider is approved, except that the
client pays in the overlay instead of by bank transfer.

---

## 0. Preconditions

| Check | How | Blocking? |
|---|---|---|
| Migrations 021–024 applied | Verified 14 Aug 2026 — all tables, RPCs, PK swap, RLS | ✅ done |
| Superuser exists | `saima.shahmir@gmail.com` | ✅ done |
| Latest code deployed | Render auto-deploys `main` | ⛔ see below |
| Render off the free plan | Free tier spins down; cold start exceeds Vapi's 20s tool timeout | ⛔ see below |
| Payoneer receiving account | USD/ACH details for the invoice panel | ⛔ |
| Vapi account concurrency | Default is 10 **account-wide**, not per number | Fine for 1–3 clients |

### Why the free plan is blocking

Render's free tier sleeps after ~15 minutes idle and takes 30–60s to wake.
`vapi_agent._server_config` sets `timeoutSeconds: 20` on every tool call. So the
first call after a quiet period plays out as: caller reaches the assistant, the
assistant tries to check availability, the tool call times out, and the caller is
told nothing is available — or the agent stalls in silence.

A dental practice's main line cannot behave that way. **Starter ($7/mo) is the
minimum**; Standard is the right answer for a line that must answer instantly.

---

## 1. Environment (Render → Receptrix → Environment)

```
PAYMENT_PROVIDER=manual

MANUAL_PAYMENT_METHOD=Payoneer (US bank transfer / ACH)
MANUAL_PAYMENT_PAYEE=<registered business name on the Payoneer account>
MANUAL_PAYMENT_EMAIL=<billing contact email>
MANUAL_PAYMENT_DETAIL=Bank: <bank name>
                      Routing (ABA): <9 digits>
                      Account: <account number>
                      Account type: Checking
MANUAL_INVOICE_DUE_DAYS=7
```

`MANUAL_PAYMENT_DETAIL` is free text and is rendered verbatim on the billing page,
so format it the way a bookkeeper expects to read it.

Also confirm still set: `LEMONSQUEEZY_TEST_MODE=false`, `BYPASS_BILLING_FOR_DEMO`
unset, `COOKIE_SECURE=true`, `ALLOWED_ORIGINS` exact.

---

## 2. Rehearse with a test business

Do the whole thing once as a fake client before touching the real one. Use a real
email you control and an obviously fake practice name — this creates a real row in
the production database.

### 2.1 Sign up exactly as a client would

Go to `/signup`. Business type **dental_clinic**. Practice name e.g.
`Testwell Orthodontics (TEST)`.

Expect afterwards:
- a `businesses` row, `billing_status='pending'`, `voice_features_enabled=false`, `hipaa_mode=false`
- **4 starter services seeded** (New Patient Exam 60m, Cleaning 45m, Emergency Visit 30m, Consultation 30m)
- default Mon–Fri 9–6 / Sat 10–4 hours
- lands on an empty `/dashboard`

```sql
SELECT id, name, business_type, billing_status, hipaa_mode FROM businesses
 WHERE name ILIKE '%testwell%';
SELECT name, duration FROM services WHERE business_id = '<id>';
```

### 2.2 Set the commercial terms (you, as superuser)

```
PUT /admin/businesses/<business_id>/plan
{
  "display_name": "Receptrix Dental — Practice Plan",
  "monthly_price_cents": 59900,
  "included_minutes": 2500,
  "overage_cents_per_minute": 40,
  "onboarding_fee_cents": 40000,
  "onboarding_fee_status": "due",
  "trial_days": 3,
  "grace_period_days": 3,
  "payment_provider": "manual"
}
```

Check `/dashboard/billing` now shows **$599.00/month**, 2,500 minutes, a $400 setup
fee marked due, and state `Not started`.

> Concession example: add `"onboarding_discount_cents": 15000` and a
> `"concession_note"` to bill $250 instead of $400. The note is the audit trail.

### 2.3 Client pays the setup fee

Client clicks **Get payment details** on the onboarding fee. Expect the invoice
panel: amount, an `RX-XXXXXXXXXX` reference, payee, ACH details, due date.

```sql
SELECT id, kind, amount_cents, status, external_reference FROM manual_invoices
 WHERE business_id = '<id>';
```

Clicking twice must **not** create a second invoice — it reuses the open one.

When the transfer lands:

```
POST /admin/invoices/<invoice_id>/settle
{ "payment_method": "payoneer", "external_reference": "<Payoneer txn id>", "notes": "" }
```

`business_plans.onboarding_fee_status` → `paid`, and the billing page shows a Paid badge.

### 2.4 Configure the receptionist

`/dashboard/front-desk`. Replace the starter services with the practice's real menu
and prices, set real hours, greeting, tone, and **transfer phone** (now actually used
by the native transfer tool — it used to be written and never read).

⚠️ Enter hours as `9:00 AM - 5:00 PM`. Anything unparseable is now rejected at save
with the offending day named, rather than silently reporting "fully booked" on calls.

### 2.5 Connect the number

Forwarding mode. Request an area code, supply the practice's published number:

```
POST /business/voice/provision
{ "area_code": "415", "connection_mode": "forwarding",
  "existing_number": "+1XXXXXXXXXX", "forwarding_type": "unconditional",
  "carrier_name": "<their carrier>" }
```

Returns the Vapi number plus carrier setup steps. Give those to the office manager.

**The single most common failure: their voicemail answers before the forward.**
It must be disabled or set to a longer timeout than the forward, or voicemail wins
the race and the assistant never receives the call.

### 2.6 Verify the line — this starts the trial

```
POST /business/voice/verify
```

Then **call the practice's published number from any phone.** On connect:
`verification_state` → `verified`, and `trial_started_at` / `trial_ends_at` are set.

The clock deliberately starts here, not at signup — number setup is never same-day
and starting at signup burns the trial on configuration.

```sql
SELECT verification_state, verified_at, connection_mode, forwarded_from_e164
  FROM vapi_phone_numbers WHERE business_id = '<id>';
SELECT trial_started_at, trial_ends_at, trial_outcome, service_state
  FROM business_plans WHERE business_id = '<id>';
```

### 2.7 Book a real appointment by voice

Call in and book. Confirm the assistant:
- greets with the configured greeting
- describes itself as a **dental and orthodontic** practice, not "a US medical clinic"
- offers real slots from the real hours
- books, and the appointment appears in `/dashboard/appointments`
- transfers to a human when asked — the call must actually **bridge**, not just recite a number

```sql
SELECT caller_name, service_name, appointment_date, appointment_time FROM appointments
 WHERE business_id = '<id>' ORDER BY created_at DESC LIMIT 5;
SELECT used_seconds, included_minutes, period_start FROM voice_usage_periods
 WHERE business_id = '<id>';
```

`used_seconds` must increment **once** per call. Vapi redelivers end-of-call reports;
the `usage_counted_at` claim in `increment_voice_usage` is what prevents double counting.

### 2.8 Trial expiry and conversion

Force expiry:

```sql
UPDATE business_plans
   SET trial_ends_at = NOW() - INTERVAL '1 day'
 WHERE business_id = '<id>';
```

Call again. Expected: **the in-flight call completes**, the line stays up, and the
*next* call gets the degraded take-a-message greeting. The billing page shows
"Your trial has ended". Service is never hard-killed on a published line during
business hours.

Then convert: issue and settle a subscription invoice.

```
POST /admin/businesses/<id>/invoices   { "kind": "subscription" }
POST /admin/invoices/<invoice_id>/settle { "payment_method": "payoneer", "external_reference": "..." }
```

`business_subscriptions.ends_at` moves to the paid-through date and entitlement
returns `active` — the same field and same path a card renewal would use.

---

## 3. Cleanup after the rehearsal

```sql
-- Cascades to services, appointments, plans, invoices, voice lines.
DELETE FROM businesses WHERE name ILIKE '%TEST%';
```

Also release the test Vapi number in the Vapi dashboard so it stops billing.

---

## 4. Real client, condensed

1. Upgrade Render off free; confirm env vars.
2. Client signs up (or you create the business and invite them).
3. `PUT /admin/.../plan` with the agreed terms.
4. Client pays the setup fee → you settle it.
5. Configure services, hours, greeting, transfer number **with them on a call**.
6. Provision in forwarding mode; send carrier instructions.
7. They configure forwarding, disable voicemail.
8. `POST /business/voice/verify`, they call in, line verifies, trial starts.
9. Day 3: issue the subscription invoice.
10. They pay → settle → active.

---

## 5. Known gaps at this stage

- **No automated trial-expiry sweep.** Expiry is evaluated lazily on dashboard load,
  on the next inbound call, and on webhook. With one client that is sufficient —
  you are watching the account daily. Build the sweep before client 3.
- **No dunning or reminder email.** Nothing chases an unpaid invoice.
- **No self-serve cancel.** Manual mode shows "contact support".
- **Overage is invoiced by hand.** `usage_summary` gives the number; raise a
  `kind: 'overage'` invoice for it.
- **BYO SIP is not wired.** If the carrier will terminate a SIP trunk, set it up in
  the Vapi dashboard and insert the row manually; the code path returns 501.
- **Vapi concurrency is 10 account-wide.** Buy headroom before ~client 5.
