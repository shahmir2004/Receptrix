# Receptrix

## Marketing Brief & Go-to-Market Plan

**Prepared:** May 2026
**Stage:** Pre-launch, founder-led
**Audience for this document:** Founder, marketing advisors, prospective marketing hires

---

## Executive Summary

Receptrix is a multi-tenant AI voice receptionist built for clinics and service businesses. It replaces missed calls, after-hours voicemail, and expensive human answering services with a HIPAA-aware AI that answers the phone, books appointments, transfers urgent calls, and writes everything back into the business's records — all on a US phone number provisioned in minutes.

The product is live, billed at **$299.99/month** for medical clinics and **$199.99/month** for general service businesses. The immediate goal is the first ten paying clinics, driven entirely by a solo, technical founder operating at a zero-dollar paid-media budget.

This brief covers what Receptrix does, the niche it serves, why the timing is right, and a concrete eight-week go-to-market plan a marketing partner can pick up and run.

---

## What Receptrix Does

Receptrix gives any clinic or service business a dedicated US phone number staffed 24/7 by an AI receptionist that sounds human, follows the business's exact rules, and integrates with its calendar and records.

### Core capabilities

- **Always-on phone answering.** Every call is picked up in under two rings — daytime overflow, evenings, weekends, holidays, and lunch breaks.
- **Natural conversation.** The AI greets callers, identifies intent, asks clarifying questions, and handles interruptions like a trained receptionist.
- **Appointment booking.** Reads live availability, books new patients and follow-ups, and writes the appointment into the dashboard.
- **Smart transfers.** Routes urgent or out-of-scope calls to a designated human number; escalates medical emergencies per the business's rules.
- **Business-specific configuration.** Each tenant configures its own greeting, tone, services, hours, transfer rules, and emergency escalation logic.
- **HIPAA-aware mode for medical clinics.** Recordings, transcripts, and call logs are disabled at the voice provider for clinic tenants.
- **Self-serve onboarding.** Sign up, pick a plan, choose a US area code, provision a number, and take live test calls — all in a single session.

### Technical foundation

FastAPI backend, Supabase Postgres for tenant-scoped data, React/Vite dashboard, Vapi for telephony and voice AI, Lemon Squeezy for billing. Webhook-signed, multi-tenant by `business_id`, deployed on Render.

### Why it's different

Existing options force a tradeoff: human answering services (Ruby, Smith.ai) are warm but cost $400–$1,200/month with per-minute overage, while generic AI voice tools are cheap but require engineering work to configure for healthcare. Receptrix is a packaged, vertical-aware product — a clinic owner can be live on a HIPAA-mode number with custom services and hours in under twenty minutes, at roughly a quarter of the price of a comparable human service.

---

## Target Niche

### Primary: independent and small-group medical clinics ($299.99/mo plan)

The wedge segment is single-location and 2–5 location practices in high-call-volume specialties where a missed call is a lost patient worth four to five figures in lifetime value.

**Best-fit specialties:**

- Dental and orthodontics
- Dermatology and med spas
- Primary care and urgent care
- Physical therapy and chiropractic
- Mental health and counseling clinics

**Buyer profile:**

- Owner-operator or practice manager
- 1–10 providers
- Currently using voicemail, a part-time front desk, or a legacy answering service
- Loses 15–40+ calls per week after hours and during peak times
- Average new-patient lifetime value of $800–$5,000+

**Why now:**

1. Voice AI quality crossed the "indistinguishable from human" line in 2024–2025.
2. Front-desk hiring is harder and more expensive than ever post-2023.
3. HIPAA-mode infrastructure (Vapi BAAs, etc.) is finally mature enough to ship.
4. Patients increasingly expect to book by phone *or* online with no friction either way.

### Secondary: general service businesses ($199.99/mo plan)

Same product, lower price point, broader TAM:

- Salons, spas, barber shops
- Law firms (especially personal injury and family law intake)
- Home services (HVAC, plumbing, electrical)
- Real estate teams and small agencies
- Veterinary clinics

This segment is bigger and faster to close, but is being kept second-priority until the clinic playbook is proven, because the clinic segment has higher ACV, sharper pain, and stronger word-of-mouth inside specialty communities.

---

## Market Opportunity

There are roughly 230,000 dental practices, 12,000 dermatology offices, 200,000 primary care practices, and 50,000+ med spas in the United States. Even capturing 0.1% of dental alone at $399.99/mo represents a ~$1.1M ARR opportunity from a single specialty. The serviceable market across the targeted clinic specialties is comfortably in the hundreds of thousands of locations.

The competitive set splits into three buckets:

1. **Human answering services** — Ruby Receptionists, Smith.ai, AnswerConnect. Warm, expensive, generic.
2. **Vertical clinic phone software** — Weave, Solutionreach, PatientPop. Bundled into broader platforms; phone is a feature, not the product.
3. **Generic AI voice platforms** — Bland, Vapi-direct, Retell. Powerful but require engineering. Not a product for a dentist.

Receptrix's defensible position is the intersection: a packaged, vertical-tuned, HIPAA-aware AI receptionist priced below the human services and faster to deploy than the platforms.

---

## Go-to-Market Plan

The plan is built for the current reality: solo technical founder, zero paid budget, eight weeks to first ten paying customers. Every tactic below was chosen because it is free, founder-doable, and biased toward the medical clinic wedge.

### Channel mix

| Channel | Role | Weekly time |
|---|---|---|
| Founder-led outreach with live AI demo | Primary acquisition | 10 hrs |
| Free tool — Missed-Call Revenue Calculator | Lead capture + SEO | 4 hrs |
| Comparison and alternative pages | Organic intent capture | 2 hrs |
| Niche community presence | Trust building, inbound | 3 hrs |
| Public "call my AI" demo number | Conversion lift, social proof | 1 hr |

### 1. Founder-led outreach with a live AI demo

The single highest-leverage tactic at this stage. Clinic owners do not buy AI receptionists from cold emails — they buy after they hear one handle a realistic call.

**Mechanics:**

1. Build a list of 200 single-location practices in one specialty (start with dental or med spa) across 2–3 metro areas using Google Maps and Apollo's free tier.
2. Cold email or LinkedIn message the owner: a short note offering a 60-second recording of Receptrix handling a sample new-patient intake call configured with the clinic's actual name, services, and hours.
3. For each "yes" reply, spin up a temporary Vapi assistant, record a sample call, send the MP3 within 24 hours.
4. Convert listens into 15-minute setup calls.

**Realistic conversion math:** 200 contacts → 2–6% reply → 5–12 demo recordings → 1–3 closed customers in the first four-week cycle.

### 2. "Missed-Call Revenue Calculator" — engineering as marketing

A single-page calculator on receptrix.com that takes a clinic's specialty, average patient lifetime value, and weekly missed-call estimate, and outputs annual revenue lost plus an estimated recovery figure. The detailed PDF report is email-gated.

This is the founder's unfair advantage — technical depth turned into a marketing asset that runs 24/7. It feeds Tactic 1 (warm reply lists) and Tactic 3 (organic search traffic on terms like "dental missed call revenue").

**Target output:** 50–200 email captures per month within 90 days.

### 3. Comparison and alternative pages for SEO

Clinic owners actively search for "Ruby Receptionists alternative," "Smith.ai cost," and "AI receptionist vs answering service." These are the highest-intent terms in the category and the easiest first SEO wins for a new domain.

**Initial pages:**

- Receptrix vs Ruby Receptionists
- Receptrix vs Smith.ai
- AI receptionist vs human answering service
- Best Smith.ai alternative for dental clinics

Each page uses an honest comparison table (price, HIPAA, after-hours, booking integration, setup time), schema markup, and internal links from the homepage. Expect first organic leads in 60–90 days.

### 4. Niche community presence

Practice owners cluster in a small number of well-known online watering holes — Dentaltown, r/Dentistry, r/medicine, the "Dental Practice Management" Facebook group, and several med-spa owner communities. The play is to spend thirty minutes a day answering operational questions about phones, intake, and no-shows for the first two weeks without pitching anything, then begin soft-linking the calculator (Tactic 2) once trust is established.

This is the channel most likely to produce surprise inbound — a single thoughtful answer that gets pinned can drive months of warm DMs.

### 5. Public "call my AI" demo number

A single permanent US phone number on the homepage configured as a realistic demo dental clinic. Any prospect, journalist, or social-media visitor can call and experience the product in 60 seconds — zero forms, zero scheduling, zero friction.

The same recording doubles as social content: a 30-second screen-recording of a real demo call, posted on LinkedIn and Twitter with the number visible, is one of the strongest top-of-funnel assets available to a voice AI company. Cost: roughly $10/month for the Vapi number.

---

## Eight-Week Execution Sequence

| Week | Focus |
|---|---|
| 1 | Provision public demo number (Tactic 5). Join all target communities (Tactic 4). Begin daily 30-min participation. |
| 2 | Ship the Missed-Call Revenue Calculator (Tactic 2). Publish first two comparison pages (Tactic 3). |
| 3 | Build 200-clinic outreach list. Send first 50 emails (Tactic 1). |
| 4 | Send remaining 150 outreach messages. Record demos for replies. Publish remaining comparison pages. |
| 5 | Run booked demo calls. First customer closes targeted this week. |
| 6 | Iterate cold-email copy based on reply data. Begin second specialty (e.g., med spa). |
| 7 | Publish the calculator results data on LinkedIn ("we analyzed 500 clinics; here's how much they're losing"). |
| 8 | Review pipeline. Decide whether to hire a part-time SDR/contractor on a percent-of-revenue basis to scale Tactic 1. |

---

## Success Metrics

**North star (pre-launch through week 8):** Paying clinic customers.

**Leading indicators tracked weekly:**

- Outreach sent / replies / demo recordings delivered
- Email captures from the calculator
- Demo phone number call count and average call duration
- Organic search impressions and clicks on comparison pages
- Inbound DMs and mentions from target communities

**Stretch targets by end of week 8:**

- 10 paying customers (mix of $299 and $199 plans)
- 250+ email subscribers from the calculator
- 4 comparison pages indexed and ranking on page 1–3 for at least one buyer query
- 50+ inbound demo calls to the public number

---

## What a Marketing Partner Could Own

If a marketing hire or contractor were brought in to accelerate this plan, the highest-leverage handoffs would be:

1. **Outreach operations** — list building, sequencing, reply triage, demo logistics. Founder stays on the actual demo calls and closes.
2. **Content production** — comparison pages, calculator landing copy, LinkedIn posts, community answers ghost-edited from the founder's drafts.
3. **Community management** — daily presence across the five target communities, surfacing the questions the founder should personally answer.
4. **Analytics and reporting** — weekly leading-indicator dashboard tied to the metrics above.

The founder retains: product positioning, pricing, the live demo, customer conversations, and the eight-week roadmap above.

---

## Appendix: Product Facts at a Glance

- **Pricing:** $299.99/mo medical clinic, $199.99/mo general business
- **Phone numbers:** US, dedicated, provisioned in minutes
- **Voice provider:** Vapi (HIPAA mode available)
- **Data:** Supabase Postgres, tenant-scoped by business_id
- **Billing:** Lemon Squeezy
- **Compliance posture:** HIPAA-aware; clinic mode disables recordings, transcripts, and call logs; BAAs required with Vapi, Supabase, and hosting provider before real PHI
- **Time from signup to live phone:** under 20 minutes
