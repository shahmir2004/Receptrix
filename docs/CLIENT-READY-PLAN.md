# Receptrix — First-Client-Ready Master Plan (Features + Marketing)

> Status: approved planning baseline — 2026-07-07
> This is the master plan. The detailed docs it commissions live in `docs/plans/` (features) and `docs/marketing/` (marketing) as they are written.

## Context

Receptrix is a multi-tenant AI voice receptionist SaaS — FastAPI + Supabase + Vapi voice + Lemon Squeezy billing + React 19/Vite/Tailwind 4 frontend, deployed on Render. Goal: "first client ready" — planning docs covering UI revamp, Lemon Squeezy payments, concrete onboarding, AI call flows, future improvements, plus a **separate** marketing implementation plan. Exploration (3 codebase audits + graphify graph) showed most infrastructure already exists; the gaps are specific and fully inventoried below.

### Owner decisions (locked)
1. **UI**: keep current dark indigo design system; polish + conversion fixes only, no redesign.
2. **Trust content**: remove fabricated testimonials/stats/logos; replace with honest, demo-led proof.
3. **Marketing**: US independent clinics, dental-first, zero-budget founder-led — operationalize the existing `docs/receptrix-marketing-brief.md`, don't rewrite it.
4. **Scope**: docs first; implementation follows the roadmap phases.

### Key findings the docs are built on (verified)
- **Billing (`billing.py`)**: checkout + HMAC webhook verification + 3 variants ($299.99 medical / $399.99 dental / $199.99 general) + 3-day trial + gating all work. **Critical gap**: webhook maps events only via `custom_data.business_id` — renewals/cancellations/payment-failures 400 out (no lookup by `provider_subscription_id`). Also: no idempotency on `provider_event_id`, no customer portal/cancel UI, prices hardcoded in both `billing.py` and `Pricing.tsx` (backend `/pricing` endpoint unused), `voice_usage_periods` never written (500-min cap is unenforced).
- **AI call flows (`vapi_agent.py`)**: 7 working tools, provisioning, test call, live web demo. Gaps: `transfer_call` returns a string (no real forwarding), hardcoded "US medical clinic" prompt + `hipaaEnabled=true` for ALL types (fix: dental keeps HIPAA — dental practices are covered entities; only general drops it), no voice block, no reschedule/cancel/take-message tools, no SMS/reminders, double-booking race, `appointment_buffer_minutes` ignored.
- **Onboarding**: pricing CTAs don't pass the chosen plan (all → generic `/signup`, defaults medical_clinic); no post-signup checkout redirect; activation steps scattered across non-routable dashboard tabs; `SetupBanner.tsx` is a static nag; no onboarding-state endpoint (signals exist to derive one).
- **Frontend**: fake testimonials/stats/logos; FAQ claims nonexistent integrations; HowItWorks says "forward your number" (wrong — Vapi provisions numbers); `Rs.`/`+92` locale leaks in `AppointmentModal.tsx`; dead legal links; no `/billing` page; 3 competing fonts; orphan files.
- **Secrets nuance**: `.env` was never committed (verified via git); but `business_config.json` IS committed with a real +92 phone number and is load-bearing at startup (don't delete — fix values).
- **Existing docs**: marketing brief (current, but internally inconsistent 2-vs-3 tiers, medical-primary ICP), prospect overview (3-tier correct, false integration claims ~line 153), render-deployment.md (current runbook), voice-calling-plan.md (superseded SignalWire-era — ignore).

## Deliverables

### A. New docs — `docs/plans/` (features) and `docs/marketing/` (separate)

1. **`docs/plans/00-current-state.md`** — truth baseline every other doc cites: system map, DONE/PARTIAL/MISSING status tables for billing, voice/AI, onboarding, frontend; legacy register (dead vs load-bearing: `config.py`+`business_config.json` startup dependency, `receptionist.py` `/chat`); env/secrets posture; **"claims vs reality" table** (each public claim → true/false/roadmap) that feeds the truth pass and marketing claims discipline.

2. **`docs/plans/01-client-ready-roadmap.md`** — the sequencing backbone (single source of phase IDs; all other docs reference, never restate):
   - **Definition of "first client ready"** acceptance checklist (can charge, can cancel, can't double-book, no false claims, legal pages live).
   - **Phase 0 — Truth & Trust** (all S/M): remove fake proof, FAQ/HowItWorks truth pass, locale fixes, Privacy/Terms/refund pages, prospect-overview truth pass, secrets hygiene.
   - **P0 — Revenue path**: webhook lookup by `provider_subscription_id` (CRITICAL PATH), idempotency, full event matrix, `/billing` page + Lemon Squeezy customer portal, pricing single-source, per-type prompt + voice block, real `transfer_call`, booking race fix, production cutover.
   - **P1 — Onboarding**: concierge runbook (unblocks client #1 immediately), plan propagation `/signup?plan=` → post-signup checkout redirect, `/onboarding/status` derived endpoint, routable tabs, guided checklist, usage metering + 80% alert.
   - **P2 — Call-flow depth**: SMS confirmations/reminders, reschedule/cancel/take-message tools, after-hours + emergency script, minute-cap enforcement.
   - **P3 — Polish/debt**: dead-code removal, config.py decoupling, fonts, `/chat` decision.
   - **Cut line**: Phase 0 + P0 + concierge runbook = ready to sign client #1.
   - Effort (S/M/L) + dependencies per item; risk register (incl. billing-fix-before-any-subscriber, HIPAA-stays-for-dental, marketing traffic gated on Phase 0, demo-assistant parity).

3. **`docs/plans/02-ui-revamp.md`** — scope-guarded polish plan: truth pass spec (Testimonials/StatsBar/Marquee → demo-led proof, honest founder framing), FAQ/HowItWorks copy corrections, legal pages + footer wiring, routable dashboard tabs + `/billing` route shell, locale fixes, `Pricing.tsx` consumes `/pricing` + CTAs carry plan, conversion pass (hero hierarchy, demo above fold), hygiene backlog, acceptance checklist.

4. **`docs/plans/03-billing-payments.md`** — Lemon Squeezy plan: critical webhook-fallback fix spec with event→state mapping table, idempotency, full LS event matrix (created/updated/cancelled/resumed/expired/paused/payment_failed/recovered), customer-portal surface + `/billing` page spec, pricing single-source, usage metering + cap policy, trial/dunning states diagram, production cutover (cross-linked to render-deployment.md), test plan (LS test-mode event replay, tampered signature, duplicate delivery).

5. **`docs/plans/04-onboarding.md`** — concrete activation funnel: pricing CTA → `/signup?plan=` → checkout redirect → business info → hours → services → provision → configure AI → test call → live; `/onboarding/status` endpoint (derived from existing signals, no new table); guided checklist UI replacing SetupBanner; scripted first-test-call "aha" moment; **concierge onboarding runbook for client #1** (manual founder steps — de-risks everything); edge cases (abandoned checkout, provisioning failure, trial expiry mid-flow); funnel metrics.

6. **`docs/plans/05-ai-call-flows.md`** — the concrete call-flow spec (genuinely missing today): canonical flow per business type (dental first), prompt templating per type (HIPAA stays on for medical AND dental), voice selection + demo parity rule, real transfer implementation, new tool specs (reschedule/cancel/take_message/request_callback with payload schemas), booking integrity (race fix + buffer minutes), after-hours behavior, SMS confirmation/reminder design (HIPAA-safe content, provider decision), failure modes, scripted test matrix.

7. **`docs/plans/06-future-roadmap.md`** — post-first-client, each item with a trigger condition ("build when N clients ask"): Google Calendar first (makes the FAQ claim true), dental PMS integrations (Dentrix/Open Dental), number porting/BYON, multi-location + seats, analytics depth, outbound recall campaigns, opt-in recordings under BAA, pricing evolution (overage/annual), explicit non-goals.

8. **`docs/marketing/marketing-implementation-plan.md`** (separate per request) — operationalizes the existing brief: dental-first overlay (overrides brief's medical-primary), **hard gate: no outreach until Phase 0 + P0 complete** (referenced by roadmap phase ID), week-by-week founder execution checklist mapped to the brief's 8 weeks, honest-proof asset pipeline (live demo as hero proof, demo recording, pilot case-study template with consent language), dental clinic list-building + outreach sequence, **approved/banned claims list** ("HIPAA-mode configuration" not "HIPAA compliant" until BAAs; no integration claims), 3-tier talk track + pilot discount floor, zero-budget channels, first-client pilot playbook (links to concierge runbook), measurement + weekly review ritual.

### B. Updates to existing docs (small, targeted)

- `docs/receptrix-marketing-brief.md` — errata only: 2-tier → 3-tier pricing (lines ~15, 193, 215), dental-first ICP note, pointer to new implementation plan + traffic gate. Regenerate PDF afterward.
- `docs/receptrix-prospect-overview.md` — truth pass (remove integrations claim ~line 153, align with claims table). Regenerate PDF afterward.
- `docs/voice-calling-plan.md` — one-line deprecation header pointing to `docs/plans/05-ai-call-flows.md`.
- `README.md` (root) — 3-tier pricing fix + docs index for `docs/plans/` and `docs/marketing/`.
- `docs/render-deployment.md` — extend cutover checklist with P0 verification items (webhook fallback + idempotency verified, LS live mode, BYPASS off).

`CLAUDE.md` stays unchanged until implementation lands new endpoints.

## Execution order

1. Write `00-current-state.md` first (everything cites it), then `01-client-ready-roadmap.md` (everything references its phase IDs), then 02–06, then the marketing plan, then the existing-doc updates.
2. Ground every claim in the audit findings above (docs should cite real paths like `billing.py`, `vapi_agent.py`, `Pricing.tsx`, `SetupBanner.tsx`).
3. Cross-reference by phase ID only — no duplicated timelines across docs.
4. After docs: implement per roadmap — Phase 0 truth pass → P0 billing/webhook + checkout wiring → P1 onboarding wizard → P2 call-flow depth. Marketing outreach starts only after Phase 0 + P0 ship.

## Verification

- Every DONE/PARTIAL/MISSING claim in `00-current-state.md` spot-checkable against the named file (billing.py webhook path, vapi_agent.py transfer_call, Pricing.tsx CTAs, etc.).
- Roadmap consistency: every P0–P3 item appears in exactly one owning plan doc (cross-reference table in 01).
- Marketing plan contains zero engineering timelines — only phase-ID gates.
- No new doc contradicts CLAUDE.md production rules (Vapi-only, business_id scoping, no PHI to Lemon Squeezy, HIPAA for medical+dental).
- Render check: `docs/render-deployment.md` additions stay consistent with `render.yaml` env vars.
