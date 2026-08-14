# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## What Receptrix Is

Receptrix is a multi-tenant AI voice receptionist SaaS for clinics and service businesses. Each business gets a phone line answered by a Vapi assistant, configures its receptionist, and books appointments into Supabase-scoped tenant data.

Pricing is **per business**, not per business type. Commercial terms live in the `business_plans` table (price, included minutes, overage rate, onboarding fee and any concession, trial length, `service_state`). The old `$199.99 / $299.99 / $399.99` business-type plans in `billing.py` are legacy and being retired; do not add new logic that derives price from `business_type`. The `pricing_plans` table is a template catalog for pre-filling a sales form only.

Full pricing rationale and unit economics: `docs/pricing-and-unit-economics.md`.

## Development Commands

```bash
pip install -r requirements.txt
python main.py
uvicorn main:app --host 0.0.0.0 --port 8000

cd frontend
npm install
npm run dev
npm run build
```

## Architecture

Primary stack: FastAPI, Supabase Postgres, React/Vite, Lemon Squeezy billing, and Vapi voice.

Vapi call flow:

```text
PSTN call -> Vapi phone number
  -> Vapi assistant configured by /business/voice/provision
  -> POST /webhooks/vapi
  -> tool-calls resolved by Vapi phone number or assistant id
  -> vapi_agent.py reads clinic settings/services/hours live
  -> database.py writes callers, appointments, call logs, and audit events by business_id
```

Key modules:

- `main.py` - FastAPI app, auth, billing, Vapi provisioning, Vapi webhook, dashboard APIs.
- `billing.py` - Lemon Squeezy checkout, webhook signature verification, subscription state.
- `vapi_client.py` - Vapi REST client wrapper.
- `vapi_agent.py` - Vapi assistant payloads and tool-call handlers.
- `tenant.py` - Business config cache and Vapi/phone tenant resolution.
- `database.py` - Supabase operations for callers, calls, appointments, availability, and audit events.
- `auth.py` - Supabase auth, secure cookies, CSRF, business membership checks.
- `frontend/` - React/Vite dashboard and landing page.

## Production Rules

- Vapi is the only voice and AI call provider. All calls terminate on Vapi.
- A customer's number may reach Vapi three ways, tracked by `vapi_phone_numbers.connection_mode`: `vapi_managed` (we buy the number), `forwarding` (their carrier forwards to our Vapi DID), or `byo_sip` (their carrier terminates a SIP trunk to Vapi). This is not an alternate voice provider - do not collapse it back to Vapi-only numbers.
- SIP credentials are never stored in Postgres. They transit to Vapi once; we keep only `vapi_credential_id`. There is no KMS here and the backend bypasses RLS with the service-role key.
- **HIPAA is a paid add-on, not a default.** `compliancePlan.hipaaEnabled` follows the per-business setting and defaults false. `artifactPlan` (recordings, transcripts, logging all disabled) stays on for *every* tenant unconditionally - never make it depend on the add-on.
- Entitlement decisions belong in `entitlement.py`. Do not re-derive billing state from a status string, and never in the frontend.
- A phone line is only `verified` by a real inbound call. The trial clock starts there, not at signup.
- Do not store Vapi recordings, transcripts, or PHI-bearing call artifacts.
- Do not send PHI to Lemon Squeezy.
- Use `business_id` for every tenant-scoped query and write.
- Voice provisioning and test-call endpoints require owner/admin access.
- Webhooks must verify `LEMONSQUEEZY_WEBHOOK_SECRET` or `VAPI_WEBHOOK_SECRET`.
- Production deploys need exact `ALLOWED_ORIGINS`, `ALLOWED_HOSTS`, `COOKIE_SECURE=true`, and BAAs with Vapi, Supabase, and the hosting provider before real PHI.

## Configuration

Required backend env vars:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `VAPI_API_KEY`
- `VAPI_PUBLIC_KEY`
- `VAPI_WEBHOOK_SECRET`
- `LEMONSQUEEZY_API_KEY`
- `LEMONSQUEEZY_STORE_ID`
- `LEMONSQUEEZY_MEDICAL_VARIANT_ID`
- `LEMONSQUEEZY_DENTAL_VARIANT_ID`
- `LEMONSQUEEZY_GENERAL_VARIANT_ID`
- `LEMONSQUEEZY_WEBHOOK_SECRET`
- `SERVER_URL`

Development-only:

- `BYPASS_BILLING_FOR_DEMO=true` allows Vapi provisioning before a Lemon Squeezy webhook marks the subscription active. Keep it false in production.
- `DEMO_ACCOUNT_EMAIL` / `DEMO_ACCOUNT_PASSWORD`: signing in with these exact credentials auto-creates the demo user (email pre-confirmed) and links it as owner of the seeded demo business (`VAPI_DEMO_BUSINESS_ID`). The dashboard then shows a demo-only "Call Agent" tab (in-browser Vapi web call).
- `frontend/src/lib/demo.ts` `DEMO_BUSINESS_ID` must stay in sync with `VAPI_DEMO_BUSINESS_ID` (both default to `00000000-0000-0000-0000-000000000001`).

## Codebase Search

A graphify knowledge graph exists at `graphify-out/`.

Rules:

- Before architecture or codebase answers, read `graphify-out/GRAPH_REPORT.md`.
- If `graphify-out/wiki/index.md` exists, use the wiki before raw files.
- After modifying code files, run `graphify update .` when the graphify CLI is available.
