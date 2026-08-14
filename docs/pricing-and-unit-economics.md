# Receptrix — Official Pricing & Unit Economics

| | |
|---|---|
| **Document** | Official Pricing & Unit Economics |
| **Version** | 1.3 |
| **Date** | 13 August 2026 |
| **Status** | Approved for internal reference and development |
| **Change in v1.3** | **Basic repriced $499 → $599** at the same 2,500 minutes; **$400 one-time onboarding fee** added. Pricing is now per-business (`business_plans`), so these are defaults rather than fixed tiers |
| **Change in v1.2** | Corrected overage margins (Lemon Squeezy fee on overage revenue was omitted); added worked single-client example in Section 4.5 |
| **Change in v1.1** | Basic allowance 2,000 → **2,500 min**; Pro 3,200 → **5,000 min**; Enterprise allowances raised to preserve ladder ordering |
| **Supersedes** | v1.1, v1.0; business-type pricing ($199.99 / $299.99 / $399.99, 500 min) |
| **Currency** | USD, monthly, billed via Lemon Squeezy (Merchant of Record) |

---

## 1. Executive Summary

Receptrix moves from **business-type pricing** (medical / dental / general) to **capability tiers** (Basic / Pro / Enterprise). Business type remains as an assistant-template selector; it no longer determines price.

### What changed in v1.1, and what it cost

The larger allowances **solve the central problem in v1.0**: the 40–50 calls/day customer profile now fits a tier cleanly. Pro's 5,000 minutes covers 57 calls per business day at 4 minutes, comfortably above the stated profile. Basic's 2,500 minutes covers 28 calls/day, making it a genuine entry tier rather than a trap.

That fix is not free. Blended contribution margin falls from **$407 to $339** per client, and full operating break-even moves from **33 to 58 clients**.

| Metric | v1.0 | v1.1 | Change |
|---|---|---|---|
| Blended contribution margin | $407.25 (63.7%) | **$339.35 (53.1%)** | −16.7% |
| Break-even @ $0.08 | 26 clients | **36 clients** | +38% |
| Break-even @ $0.10 | 33 clients | **58 clients** | +76% |
| Break-even @ $0.13 | 54 clients | **184 clients** | +241% |
| Capital to break-even | ~$45,000 | **~$60,000** | +33% |
| Net profit at 500 clients | $85,032/mo (26.6%) | **$51,077/mo (16.0%)** | −40% |

### The seven findings that matter

**1. Voice minutes are the entire economic story.** Vapi is 60–80% of variable cost under the new allowances. Infrastructure costs $4.46 per client per month at 1,000 clients; voice costs $175–$525. Optimising anything but voice is wasted effort.

**2. Pro at $699 for 5,000 minutes does not work — this needs a pricing decision.** Its effective rate is **$0.1398/min** against a planning cost of $0.10/min. At full consumption it contributes 22.6%; at premium voice it contributes **1.2%**. Its zero-margin ceiling is 5,062 minutes against a 5,000-minute allowance — **1.2% headroom**. Section 2.5 sets out the fix.

**3. The lean voice stack is now mandatory, not optional.** At $0.13/min these allowances need **184 clients** to break even. At $0.08 it is 36. The voice-stack choice is no longer a preference; it decides whether the business is viable.

**4. Compliance is a $3,454/month toll.** HIPAA BAAs require Vapi's add-on ($2,000/mo), Supabase Team + HIPAA ($949/mo), and Render Scale ($499/mo + 20% compute premium). Fixed costs jump from **$95 to $3,549** — a 37× step change buying no product improvement.

**5. Launching general-business-first now saves even more than in v1.0.** Deferring compliance pulls break-even from ~58 clients in month 14 to **~16 clients in month 5**, and capital from ~$60,000 to **~$16,000**. The gap between the two strategies widened with the larger allowances.

**6. Average call length is your highest-leverage engineering KPI.** Cutting 4 minutes to 3 reduces COGS by 25% — worth more than every available infrastructure optimisation combined.

**7. Metered overage is not optional, and it is not built.** The `voice_usage_periods` table exists in migration 017 but **no code reads or writes it**. Highest-priority development item.

### Headline numbers

| Metric | Value |
|---|---|
| Blended ARPU (60/30/10 mix) | **$639** |
| Blended contribution margin | **$339.35/client/mo (53.1%)** |
| Fixed cost — pre-PHI (Phase 0) | **$95/mo** |
| Fixed cost — HIPAA production (Phase 1) | **$3,549/mo** |
| Break-even — infrastructure only | **11 clients** |
| Break-even — full operating cost | **~58 clients** |
| Capital required to break-even | **~$60,000** (or ~$16,000 deferred-HIPAA) |
| Net margin at 100 clients | **7.5%** ($4,797/mo on $63,900 MRR) |
| Net margin at 500 clients | **16.0%** ($51,077/mo on $319,500 MRR) |

---

## 2. Tier Definitions

### 2.1 Price and allowance ladder

| Tier | Price/mo | Included minutes | Effective $/min | Overage $/min | Numbers | Locations | Users |
|---|---|---|---|---|---|---|---|
| **Basic** | $599 | 2,500 | $0.2396 | $0.40 | 1 | 1 | 3 |
| **Pro** | $699 | 5,000 | $0.1398 | $0.35 | 2 | 3 | 10 |
| **Enterprise E1** | $1,299 | 7,500 | $0.1732 | $0.30 | 4 | 5 | Unlimited |
| **Enterprise E2** | $1,999 | 11,500 | $0.1738 | $0.28 | 8 | 12 | Unlimited |
| **Enterprise E3** | $2,999 | 17,500 | $0.1714 | $0.25 | 15 | Unlimited | Unlimited |

**Why Enterprise allowances moved.** E1 was 6,200 minutes in v1.0. With Pro now including 5,000, an E1 tier at 6,200 would buy only 1,200 additional minutes for $600 more — nobody would ever purchase it. Enterprise allowances were raised to **7,500 / 11,500 / 17,500** so each tier remains the cheapest option in its own volume band. This was a forced consequence of the Pro change, not an independent decision.

**The effective-rate anomaly.** Note that Pro's $0.1398/min is the *cheapest minute rate in the entire lineup* — below Basic ($0.1996) and below all three Enterprise tiers ($0.171–0.174). A correct ladder declines monotonically. This one dips in the middle, which is what makes Pro both the lowest-margin tier and a cannibalisation risk for Enterprise. See Section 2.5.

### 2.2 Feature matrix

| Capability | Basic | Pro | Enterprise |
|---|---|---|---|
| Dedicated US phone number | 1 | 2 | 4–15 |
| Included voice minutes | 2,500 | 5,000 | 7,500–17,500 |
| AI receptionist, industry-tuned template | ✅ | ✅ | ✅ |
| Live appointment booking into Receptrix | ✅ | ✅ | ✅ |
| Services, hours, greeting, tone configuration | ✅ | ✅ | ✅ |
| Transfer rules + emergency escalation | ✅ | ✅ | ✅ |
| Call log, caller records, dashboard | ✅ | ✅ | ✅ |
| HIPAA-aware mode (recordings/transcripts off) | ✅ | ✅ | ✅ |
| 3-day free trial | ✅ | ✅ | ✅ |
| Support | Email, next business day | Priority, 4-hour | Dedicated CSM |
| Google Calendar / Calendly sync | — | ✅ | ✅ |
| Premium voice selection | — | ✅ | ✅ |
| After-hours + holiday rules | — | ✅ | ✅ |
| Multi-service / multi-provider routing | — | ✅ | ✅ |
| SMS confirmations and reminders | — | ✅ | ✅ |
| Analytics (booking rate, outcomes, peak hours) | — | ✅ | ✅ |
| Guided onboarding call | — | ✅ | ✅ |
| CRM integration (HubSpot, Salesforce) | — | — | ✅ |
| REST API + outbound webhooks | — | — | ✅ |
| SSO / SAML | — | — | ✅ |
| Signed BAA | — | — | ✅ |
| 99.9% uptime SLA with service credits | — | — | ✅ |
| Custom prompt engineering | — | — | ✅ |
| Quarterly business review | — | — | ✅ |
| White-label option | — | — | E3 only |

### 2.3 Capacity in calls, not minutes

At a 4-minute average across 22 business days:

| Tier | Minutes | Calls/month | Calls per business day | Fits the stated 40–50/day profile? |
|---|---|---|---|---|
| Basic | 2,500 | 625 | **28** | No — sized for smaller practices |
| Pro | 5,000 | 1,250 | **57** | **Yes, comfortably** |
| E1 | 7,500 | 1,875 | 85 | Yes, with headroom |
| E2 | 11,500 | 2,875 | 131 | Multi-location |
| E3 | 17,500 | 4,375 | 199 | Multi-location |

At a 3-minute average, Basic covers 38 calls/day and Pro covers 76.

### 2.4 Ladder verification — the correct tier is always cheapest

Total monthly bill = tier price + (minutes over allowance × tier overage rate).

| Monthly minutes | Basic | Pro | E1 | E2 | E3 | Cheapest |
|---|---|---|---|---|---|---|
| 2,500 | **$499** | $699 | $1,299 | $1,999 | $2,999 | Basic ✅ |
| 4,000 | $1,099 | **$699** | $1,299 | $1,999 | $2,999 | Pro ✅ |
| 5,000 | $1,499 | **$699** | $1,299 | $1,999 | $2,999 | Pro ✅ |
| 6,500 | $2,099 | **$1,224** | $1,299 | $1,999 | $2,999 | Pro ✅ |
| 8,000 | $2,699 | $1,749 | **$1,449** | $1,999 | $2,999 | E1 ✅ |
| 11,500 | $4,099 | $2,974 | $2,499 | **$1,999** | $2,999 | E2 ✅ |
| 17,500 | $6,499 | $5,074 | $4,299 | $3,679 | **$2,999** | E3 ✅ |
| 25,000 | $9,499 | $7,699 | $6,549 | $5,779 | **$4,874** | E3 ✅ |

**Upgrade crossover points:** Basic → Pro at 3,000 min; Pro → E1 at 6,714 min; E1 → E2 at 9,833 min; E2 → E3 at 15,071 min. The ladder is monotonic and self-selecting.

### 2.5 Pro pricing — a decision is required

This is the one place where the requested allowances break the model.

| Measure | Pro @ $699 / 5,000 min | Acceptable? |
|---|---|---|
| Effective rate | $0.1398/min | ✗ Cheapest in lineup |
| Contribution @ $0.08, full use | $258.05 (36.9%) | Marginal |
| Contribution @ $0.10, full use | $158.05 (22.6%) | ✗ Too thin |
| Contribution @ $0.13, full use | **$8.05 (1.2%)** | ✗ Effectively zero |
| Zero-margin ceiling @ $0.13 | 5,062 min | ✗ **1.2% headroom** |

A Pro customer on a premium voice stack who simply uses the allowance they paid for generates **eight dollars** of contribution. Sixty-two minutes of overage past that and the account is loss-making.

**Two ways to fix it:**

| Option | Spec | Blended CM @ $0.10 | Break-even @ $0.10 | Break-even @ $0.13 |
|---|---|---|---|---|
| *As requested* | $699 / 5,000 | $339.35 (53.1%) | 58 clients | 184 clients |
| **A — recommended** | **$899 / 5,000** | **$396.35 (56.7%)** | **36 clients** | **72 clients** |
| B — alternative | $699 / 4,000 | $360.35 (56.4%) | 48 clients | 106 clients |

### 2.5.1 Basic at $599 makes the Pro problem urgent

Repricing Basic to $599 fixed Basic — it now returns **52.6% at full consumption** (was 44.1%) with 74% headroom even on a premium voice stack. But it left only **$100 between Basic and Pro for twice the minutes**, and that gap points the wrong way.

| Monthly minutes | Basic $599 | Pro $699 | Pro $899 | Cheapest |
|---|---|---|---|---|
| 2,500 | **$599** | $699 | $899 | Basic |
| 2,750 | **$699** | $699 | $899 | tie |
| 3,000 | $799 | **$699** | $899 | Pro |
| 3,250 | $899 | **$699** | $899 | Pro |

**Above 2,750 minutes the cheapest plan is Pro — the 22.6%-margin tier.** The pricing actively funnels customers out of a 52.6% plan and into one that barely breaks even, 250 minutes past Basic's allowance. That is the opposite of what a tier ladder is for.

At Pro $899 the crossover moves to 3,250 minutes and Basic keeps a usable band. Blended contribution across the mix:

| Voice rate | Pro at $699 | Pro at $899 |
|---|---|---|
| $0.08 | $448.85 (64.2%) | **$505.85 (66.6%)** |
| $0.10 | $396.35 (56.7%) | **$453.35 (59.7%)** |
| $0.13 | $317.60 (45.4%) | **$374.60 (49.4%)** |

**Recommendation: raise Pro to $899 and keep the 5,000-minute allowance.**

- Effective rate becomes **$0.1798/min**, restoring the monotonic ladder (Basic $0.1996 → Pro $0.1798 → E1 $0.1732).
- Contribution at realistic 70% use rises to **$498.05 (55.4%)**.
- Zero-margin headroom at $0.13 goes from 1.2% to **30%**.
- Break-even at the planning base returns to **36 clients** — close to v1.0's 33, while keeping the larger allowance.
- $899 for 5,000 minutes is still $0.18/min retail, against human answering services at $1–2/min. Competitively this is not a difficult price to hold.

Option B keeps the $699 price point if that matters for positioning, at the cost of the allowance you asked for and a worse break-even.

**Everything downstream in this document is modelled on the spec as requested ($699 / 5,000)**, so the numbers show the actual consequence of that choice. Section 8 includes an Option A comparison.

### 2.6 Annual billing

Annual = **2 months free** (16.7% discount), paid upfront.

| Tier | Annual | Effective monthly |
|---|---|---|
| Basic | $4,990 | $415.83 |
| Pro | $6,990 | $582.50 |
| Enterprise E1 | $12,990 | $1,082.50 |
| Enterprise E2 | $19,990 | $1,665.83 |
| Enterprise E3 | $29,990 | $2,499.17 |

**Caution under the new allowances.** Annual Pro at $582.50 effective against 5,000 minutes is **$0.1165/min** — at or below cost on a premium voice stack. Do not offer annual Pro discounting until Pro's base price is resolved per Section 2.5. Annual Basic remains healthy at $216.55/month contribution (52.1%) at 70% utilisation and $0.10/min.

---

## 3. Cost Model

### 3.1 Vapi — the dominant cost

Vapi charges a **$0.05/min platform fee** and passes model provider costs through at cost. Your all-in rate is therefore determined by which STT, LLM, and TTS providers you select. `render.yaml` already pins `VAPI_MODEL=gpt-4o-mini`, which keeps the LLM component near zero.

| Component | Lean stack | Balanced | Premium voice |
|---|---|---|---|
| Vapi platform fee | $0.050 | $0.050 | $0.050 |
| STT (Deepgram Nova) | $0.006 | $0.008 | $0.010 |
| LLM (gpt-4o-mini) | $0.004 | $0.007 | $0.012 |
| TTS | $0.010 | $0.020 | $0.045 |
| Telephony (inbound US) | $0.010 | $0.012 | $0.015 |
| **All-in per minute** | **$0.080** | **$0.097** | **$0.132** |

**Under v1.1 allowances the voice-stack choice becomes existential.** Break-even swings from 36 clients to 184 across this range. In v1.0 the same swing was 26 to 54. The larger allowances removed the margin buffer that previously absorbed a premium TTS.

**Treat the lean stack as a hard requirement.** Bring-your-own API keys and an economical TTS (Deepgram Aura or equivalent) are now architectural constraints, not optimisations.

**Other Vapi costs**

- Phone numbers: **$2.00/number/month**
- HIPAA add-on: **$2,000/month** (flat, required for BAA)

### 3.2 Supabase

Storage per client is negligible. HIPAA mode disables transcripts and recordings, so you persist only structured rows.

| Row type | Approx. size |
|---|---|
| Caller record | ~300 B |
| Call log | ~500 B |
| Appointment | ~400 B |
| Audit event | ~300 B |
| **Per call** | **~1.5 KB** |

At the higher v1.1 allowances a Basic client generates ~625 calls/month = **0.94 MB/month, or 11 MB/year**. Five hundred mixed clients generate roughly 12 GB/year — about $0.50/month in overage past the 8 GB allowance.

| Plan | Cost | Includes | Required for |
|---|---|---|---|
| Pro | $25/mo | 8 GB, 250 GB egress, 100k MAU, $10 compute credit | Phase 0 |
| Team | $599/mo | Same + SOC 2, SSO, PITR | Phase 1 (HIPAA prerequisite) |
| HIPAA add-on | $350/mo | BAA | Phase 1 |
| **Phase 1 total** | **$949/mo + compute** | | |

Overage rates: storage $0.125/GB, egress $0.09/GB, MAU $0.00325. Compute: Micro $10, Small $15, Medium $60, Large $110, XL $210.

**Free and Pro plans do not support HIPAA at any price.** The $599 Team plan is a hard prerequisite for a BAA.

### 3.3 Render

Render restructured to a flat workspace fee plus per-second compute in April 2026.

| Workspace plan | Cost | Bandwidth | Notes |
|---|---|---|---|
| Hobby | $0 | 5 GB | — |
| Pro | $25/mo | 25 GB | Phase 0 |
| Scale | $499/mo | 1 TB | **Required for HIPAA BAA** |
| Enterprise | Custom | Custom | — |

Compute instances: Starter $7 (0.5 CPU / 512 MB), Standard $25 (1 CPU / 2 GB), Pro $85 (2 CPU / 4 GB), Pro Plus $175 (4 CPU / 8 GB), Pro Ultra $450 (8 CPU / 32 GB). Bandwidth overage $0.15/GB. **HIPAA workloads on Scale carry a 20% premium on compute spend.**

**Load sizing.** Each call generates roughly 8 HTTP requests. The larger allowances raise per-client call volume, but the absolute numbers remain small: at 1,000 clients averaging 1,200 calls/month that is ~9.6M requests/month, ~3.7 req/sec average with business-hour peaks around 20–35 req/sec. FastAPI on 2 vCPU still absorbs this.

| Clients | Compute | Monthly (Phase 1, incl. 20% premium) |
|---|---|---|
| 0–50 | Standard ×1 | $30 |
| 50–150 | Standard ×2 | $60 |
| 150–400 | Pro ×2 | $204 |
| 400–1,000 | Pro Plus ×2 | $420 |
| 1,000+ | Pro Plus ×3 | $630 |

### 3.4 Lemon Squeezy

**5% + $0.50 per transaction.** As Merchant of Record, Lemon Squeezy absorbs global sales tax and VAT compliance.

| Tier | Price | LS fee | Effective rate |
|---|---|---|---|
| Basic | $499 | $25.45 | 5.10% |
| Pro | $699 | $35.45 | 5.07% |
| E1 | $1,299 | $65.45 | 5.04% |
| E2 | $1,999 | $100.45 | 5.03% |
| E3 | $2,999 | $150.45 | 5.02% |

### 3.5 Fixed cost stack — the two phases

| Line item | Phase 0 (pre-PHI) | Phase 1 (HIPAA production) |
|---|---|---|
| Vapi HIPAA add-on | — | $2,000 |
| Supabase plan | Pro $25 | Team $599 |
| Supabase HIPAA add-on | — | $350 |
| Supabase compute (net of credit) | $0 | $5 |
| Render workspace | Pro $25 | Scale $499 |
| Render compute (+20% HIPAA premium) | $25 | $30 |
| Monitoring (Sentry) | $0 | $26 |
| Domain, email, misc. | $20 | $40 |
| **Total** | **$95/mo** | **$3,549/mo** |

**Fixed cost is genuinely fixed.** It barely moves with scale:

| Clients | Phase 1 fixed cost | Per client |
|---|---|---|
| 10 | $3,549 | $354.90 |
| 25 | $3,560 | $142.40 |
| 50 | $3,570 | $71.40 |
| 100 | $3,638 | $36.38 |
| 250 | $3,802 | $15.21 |
| 500 | $4,098 | $8.20 |
| 1,000 | $4,458 | $4.46 |

The compliance stack punishes small scale brutally and becomes irrelevant past ~200 clients.

---

## 4. Unit Economics

**Formula.** Contribution margin = Price − (minutes × rate) − (numbers × $2) − (price × 5% + $0.50) − $1.50 variable infrastructure.

### 4.1 At 100% allowance consumption (worst case / margin floor)

| Tier | Price | Minutes | CM @ $0.08 | CM @ $0.10 | CM @ $0.13 |
|---|---|---|---|---|---|
| Basic | $499 | 2,500 | $270.05 (54.1%) | $220.05 (44.1%) | $145.05 (29.1%) |
| **Pro** | $699 | 5,000 | $258.05 (36.9%) | $158.05 (22.6%) | **$8.05 (1.2%)** |
| E1 | $1,299 | 7,500 | $624.05 (48.0%) | $474.05 (36.5%) | $249.05 (19.2%) |
| E2 | $1,999 | 11,500 | $961.05 (48.1%) | $731.05 (36.6%) | $386.05 (19.3%) |
| E3 | $2,999 | 17,500 | $1,417.05 (47.3%) | $1,067.05 (35.6%) | $542.05 (18.1%) |

Every tier now sits below 50% at the planning base. Pro is the outlier and the problem.

### 4.2 At 70% allowance consumption (realistic)

| Tier | Minutes used | CM @ $0.08 | CM @ $0.10 | CM @ $0.13 |
|---|---|---|---|---|
| Basic | 1,750 | $330.05 (66.1%) | $295.05 (59.1%) | $242.55 (48.6%) |
| Pro | 3,500 | $378.05 (54.1%) | $308.05 (44.1%) | $203.05 (29.0%) |
| E1 | 5,250 | $804.05 (61.9%) | $699.05 (53.8%) | $541.55 (41.7%) |
| E2 | 8,050 | $1,237.05 (61.9%) | $1,076.05 (53.8%) | $834.55 (41.7%) |
| E3 | 12,250 | $1,837.05 (61.3%) | $1,592.05 (53.1%) | $1,224.55 (40.8%) |

At realistic utilisation the model holds — but the margin *floor* in 4.1 is what a bad month looks like, and Pro's floor is zero.

### 4.3 Blended contribution

Assumed mix: **60% Basic / 30% Pro / 10% Enterprise E1**.

| Metric | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|
| Blended ARPU | $639.00 | $639.00 | $639.00 |
| Blended variable cost | $247.15 | $299.65 | $378.40 |
| **Blended contribution margin** | **$391.85 (61.3%)** | **$339.35 (53.1%)** | **$260.60 (40.8%)** |
| *v1.0 comparison* | *$446.17 (69.8%)* | *$407.25 (63.7%)* | *$348.87 (54.6%)* |

### 4.4 Overage margin

Overage is billed on the same Lemon Squeezy subscription, so **it carries the 5% platform fee too** (the $0.50 fixed fee is per invoice and is already absorbed in the base subscription). Kept per minute = overage price − voice rate − 5% of overage price.

| Tier | Overage price | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|---|
| Basic | $0.40 | $0.3000 (75.0%) | $0.2800 (70.0%) | $0.2500 (62.5%) |
| Pro | $0.35 | $0.2525 (72.1%) | $0.2325 (66.4%) | $0.2025 (57.9%) |
| E1 | $0.30 | $0.2050 (68.3%) | $0.1850 (61.7%) | $0.1550 (51.7%) |
| E2 | $0.28 | $0.1860 (66.4%) | $0.1660 (59.3%) | $0.1360 (48.6%) |
| E3 | $0.25 | $0.1575 (63.0%) | $0.1375 (55.0%) | $0.1075 (43.0%) |

Overage is far more profitable than base subscription at every tier — and under v1.1 that gap widened. Overage is now the main margin repair mechanism, which makes the unbuilt metering in Section 7.2 a commercial emergency rather than a technical to-do.

*Corrected in v1.2. The v1.1 table computed margin as `(price − rate) / price` and omitted the Lemon Squeezy fee on overage revenue, overstating every figure by roughly 2.5 percentage points. Break-even and projections are unaffected — those are driven by base-allowance contribution, not overage.*

### 4.5 Worked example — one Basic client

The most common question this document gets asked. A single Basic client at **$599** consuming their full 2,500-minute allowance:

| Line | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|
| Revenue | $599.00 | $599.00 | $599.00 |
| Vapi voice (2,500 min) | −$200.00 | −$250.00 | −$325.00 |
| Vapi phone number | −$2.00 | −$2.00 | −$2.00 |
| Lemon Squeezy (5% + $0.50) | −$30.45 | −$30.45 | −$30.45 |
| Supabase + Render variable | −$1.50 | −$1.50 | −$1.50 |
| **Contribution** | **$365.05 (60.9%)** | **$315.05 (52.6%)** | **$240.05 (40.1%)** |

At 70% utilisation (1,750 min) that rises to **$425.05 / $390.05 / $337.55** — 71.0% / 65.1% / 56.4%.

**Zero-margin ceiling:** 7,063 min at $0.08, 5,650 at $0.10, 4,347 at $0.13 — headroom of 183% / 126% / 74% over the allowance. At $499 the premium-voice headroom was only 45%, so the reprice removed the tier's main fragility.

**One-time onboarding fee, $400.** Lemon Squeezy takes $20.50 (5% + $0.50), netting **$379.50**. It bills as a separate one-time checkout — Lemon Squeezy has no setup-fee concept on a custom-price subscription — so the sequence is: charge the fee → do the setup → verify the line → start the trial → subscription checkout. Concessions are recorded per client in `business_plans.onboarding_discount_cents` with a `concession_note`.

*Figures below in this section reflect the earlier $499 price and are retained for comparison; the per-client model in `business_plans` supersedes fixed tiers.*

**With pay-as-you-go on top:**

| Scenario | Revenue | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|---|
| Allowance only — 2,500 min | $499 | $270.05 | $220.05 | $145.05 |
| +10% — 2,750 min | $599 | $345.05 | $290.05 | $207.55 |
| +25% — 3,125 min | $749 | $457.55 | $395.05 | $301.30 |
| +50% — 3,750 min | $999 | $645.05 | $570.05 | $457.55 |
| +76% — 4,400 min (50 calls/day) | $1,259 | $840.05 | $752.05 | $620.05 |

Contribution *margin* rises with usage — 44.1% → 52.7% → 59.7% at $0.10 — because overage earns 70% against the base allowance's 44%.

Annually at $0.10: **$2,641** allowance-only, **$4,741** at +25%, **$9,025** at the 50-calls/day profile.

**What is actually left after fixed costs are shared:**

| Clients | Opex/client | Net — allowance only | Net — +25% overage |
|---|---|---|---|
| 1 | $3,549.00 | −$3,328.95 | −$3,153.95 |
| 25 | $450.40 | −$230.35 | −$55.35 |
| 50 | $357.40 | −$137.35 | +$37.65 |
| 100 | $291.38 | −$71.33 | +$103.67 |
| 500 | $237.20 | **−$17.15** | +$157.85 |

**A Basic client who exactly maxes their allowance and pays no overage never covers its share of fully-loaded operating cost — not even at 500 clients.** At $220.05 contribution against $237.20 of allocated opex it runs $17 short, and is carried by Pro and Enterprise.

This is a property of the tier, not a defect: Basic is priced as an entry point. It turns genuinely profitable at roughly **+8% overage (200 minutes)** at 500 clients, or +25% at 50 clients. Pre-HIPAA the picture is far better — with $95/month of fixed cost, one Basic client nets **$125.05** standalone and $210.55 once you have ten.

**Implication for metering.** At 100 clients the difference between billing overage and not billing it is **$17,500/month of uninvoiced revenue**. See Section 7.2.

### 4.6 Margin ceilings — never exceed these

The minute volume at which contribution margin reaches **zero**, if overage were not billed, with headroom over the tier's own allowance:

| Tier | Allowance | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|---|
| Basic | 2,500 | 5,876 (+135%) | 4,700 (+88%) | 3,616 (+45%) |
| **Pro** | 5,000 | 8,226 (+65%) | 6,580 (+32%) | **5,062 (+1.2%)** |
| E1 | 7,500 | 15,301 (+104%) | 12,240 (+63%) | 9,416 (+26%) |
| E2 | 11,500 | 23,513 (+105%) | 18,810 (+64%) | 14,470 (+26%) |
| E3 | 17,500 | 35,213 (+101%) | 28,170 (+61%) | 21,670 (+24%) |

**Pro's 1.2% headroom is the single most dangerous number in this document.** Every other tier retains at least 24% buffer at premium voice. Pro has 62 minutes.

### 4.7 LTV and CAC targets

At blended CM of $339.35 and $0.10/min:

| Monthly churn | Avg. lifetime | LTV | Max CAC @ 3:1 | Max CAC @ 4:1 |
|---|---|---|---|---|
| 2% | 50 months | $16,968 | $5,656 | $4,242 |
| 3% | 33 months | $11,199 | $3,733 | $2,800 |
| 4% | 25 months | $8,484 | $2,828 | $2,121 |
| 5% | 20 months | $6,787 | $2,262 | $1,697 |

**Plan against 4% monthly churn** until real retention data exists. That supports a CAC up to **$2,121** at 4:1 — down from $2,545 in v1.0 — with **6.3-month payback**.

---

## 5. Break-Even Analysis

### 5.1 Infrastructure break-even

| Scenario | Fixed cost | @ $0.08 | @ $0.10 | @ $0.13 |
|---|---|---|---|---|
| Phase 0 (pre-PHI) | $95 | 1 client | 1 client | 1 client |
| Phase 1 (HIPAA) | $3,549 | 10 clients | **11 clients** | 14 clients |

### 5.2 Full operating break-even

| Clients | Infra | Tools | Marketing | People | Total opex |
|---|---|---|---|---|---|
| 10 | $3,549 | $150 | $1,000 | $3,000 | $7,699 |
| 25 | $3,560 | $200 | $2,500 | $5,000 | $11,260 |
| 50 | $3,570 | $300 | $5,000 | $9,000 | $17,870 |
| 100 | $3,638 | $500 | $9,000 | $16,000 | $29,138 |
| 250 | $3,802 | $900 | $20,000 | $38,000 | $62,702 |
| 500 | $4,098 | $1,500 | $38,000 | $75,000 | $118,598 |

| Voice rate | v1.0 | **v1.1** | With Pro at $899 |
|---|---|---|---|
| $0.08 — lean stack | 26 | **36** | 26 |
| $0.10 — planning base | 33 | **58** | 36 |
| $0.13 — premium voice | 54 | **184** | 72 |

**184 clients at $0.13/min is not a viable plan.** It exceeds the client count at which you would need a full support team, and it assumes 3+ years of acquisition before the first profitable month. Either the lean voice stack or the Pro price change (ideally both) is required.

### 5.3 Capital required

Phase 1 compliance active from first sale, 3–5 net adds/month:

| Month | Clients | Gross profit | Opex | Net | Cumulative |
|---|---|---|---|---|---|
| Pre-launch ×3 | 0 | $0 | $4,045/mo | −$12,135 | −$12,135 |
| 1 | 3 | $1,018 | $7,559 | −$6,541 | −$18,676 |
| 3 | 10 | $3,393 | $7,699 | −$4,305 | −$28,565 |
| 6 | 22 | $7,465 | $10,547 | −$3,082 | −$39,035 |
| 9 | 37 | $12,555 | $14,432 | −$1,876 | −$45,789 |
| 12 | 52 | $17,646 | $18,320 | −$674 | −$49,093 |
| **14** | **62** | **$21,039** | **$20,574** | **+$465** | **−$48,733** |

Cumulative burn: **$49,198**. With a 25% contingency: **budget $60,000–$62,000.**

### 5.4 The deferred-compliance alternative — now strongly recommended

Sell **general-business clients only** for the first two quarters. No PHI, no BAA, no compliance stack. Phase 0 fixed cost is $95/month.

| Month | Clients | Gross profit | Opex | Net |
|---|---|---|---|---|
| Pre-launch ×3 | 0 | $0 | $2,000/mo | −$6,000 |
| 1 | 3 | $1,018 | $4,245 | −$3,227 |
| 2 | 6 | $2,036 | $4,345 | −$2,309 |
| 3 | 10 | $3,393 | $4,545 | −$1,152 |
| 4 | 14 | $4,750 | $5,045 | −$295 |
| **5** | **18** | **$6,108** | **$5,545** | **+$563** |

| | Phase 1 from day one | Deferred compliance |
|---|---|---|
| Break-even | ~58 clients, month 14 | **~16 clients, month 5** |
| Capital required | **$60,000** | **~$16,000** |

The gap between the two strategies **widened substantially** under v1.1 — from a 3× capital difference to nearly 4×. Thinner margins take longer to absorb a $3,454/month fixed toll.

**Recommendation: do not sign the Vapi HIPAA add-on until you have at least 15–20 clinical prospects in a committed pipeline.**

---

## 6. Risks and Guardrails

### 6.1 Pro tier margin collapse — highest priority

Replaces v1.0's "Basic volume mismatch", which the new allowances resolved.

| Scenario | Pro contribution | Verdict |
|---|---|---|
| $0.08, 70% use | $378.05 (54.1%) | Acceptable |
| $0.10, 70% use | $308.05 (44.1%) | Thin |
| $0.10, 100% use | $158.05 (22.6%) | Unacceptable |
| $0.13, 100% use | $8.05 (1.2%) | **Loss-making past 62 min of overage** |

**Mitigations, in order:** raise Pro to $899 per Section 2.5; enforce the lean voice stack for all Pro accounts and reserve premium voices for Enterprise; ship metering so overage past 5,000 minutes is actually billed.

### 6.2 Unmetered usage — now a commercial emergency

Under v1.0 allowances, metering protected margin. Under v1.1 it *creates* it — overage is the only line item earning 60–75%. Without it, Pro accounts on premium voice contribute nothing.

**Mitigation:** implement `voice_usage_periods` writes, alerts at 80% and 100%, and Lemon Squeezy usage records. Prerequisite for launch. See Section 7.2.

### 6.3 Enterprise cannibalisation

Pro at $0.1398/min is cheaper per minute than every Enterprise tier. A cost-conscious buyer at 6,000–6,700 minutes stays on Pro rather than upgrading, and Enterprise then has to be sold purely on features, SLA, and BAA.

**Mitigation:** the $899 change restores correct ordering. Failing that, sell Enterprise on the BAA and SLA — which Pro genuinely cannot offer — and accept that minute volume is not the upgrade trigger.

### 6.4 Vapi single-provider concentration

Vapi is 60–80% of COGS under v1.1 and the sole voice, telephony, and number provider per `CLAUDE.md`. A 20% Vapi increase now moves blended contribution from $339 to ~$279 and break-even from 58 to ~95 clients — materially worse than v1.0's exposure.

**Mitigation:** keep the STT/LLM/TTS layer swappable via bring-your-own keys. Review annually.

### 6.5 Call-length drift

Average call length is a live variable. At v1.1 allowances a drift from 4.0 to 4.5 minutes pushes a Pro client from 5,000 to 5,625 minutes — straight into negative contribution at premium voice.

**Mitigation:** track average duration as a first-class dashboard metric with alerting. Treat any sustained rise above 4.0 minutes as a margin incident.

### 6.6 Enterprise margin floor

Enterprise returns 18–48% at full consumption. Quote against **observed** pilot usage, never a blind assumption. Make E2/E3 minute floors negotiable per deal, with a renewal true-up when actual usage exceeds the contracted floor by 20%+.

### 6.7 Pricing verification

External prices were verified 12 August 2026 and change without notice — Render restructured its entire model in April 2026 and cut Pro bandwidth from 500 GB to 25 GB in the same release. Re-verify Section 3 quarterly.

---

## 7. Development Implementation Notes

### 7.1 Migrate from business-type to tier pricing

Pricing is currently derived from `business_type`. It must be derived from a **tier selected at checkout**, with `business_type` retained purely as the assistant-template selector.

**[billing.py:16-21](../billing.py#L16-L21)** — replace plan constants:

```python
BASIC_PLAN_ID = "receptrix_basic_monthly"
PRO_PLAN_ID = "receptrix_pro_monthly"
ENTERPRISE_E1_PLAN_ID = "receptrix_enterprise_e1_monthly"
ENTERPRISE_E2_PLAN_ID = "receptrix_enterprise_e2_monthly"
ENTERPRISE_E3_PLAN_ID = "receptrix_enterprise_e3_monthly"

BASIC_PRICE_CENTS = 49900
PRO_PRICE_CENTS = 69900            # 89900 if Section 2.5 Option A is adopted
ENTERPRISE_E1_PRICE_CENTS = 129900
ENTERPRISE_E2_PRICE_CENTS = 199900
ENTERPRISE_E3_PRICE_CENTS = 299900

BASIC_INCLUDED_MINUTES = 2500
PRO_INCLUDED_MINUTES = 5000
ENTERPRISE_E1_INCLUDED_MINUTES = 7500
ENTERPRISE_E2_INCLUDED_MINUTES = 11500
ENTERPRISE_E3_INCLUDED_MINUTES = 17500

OVERAGE_CENTS_PER_MINUTE = {
    "basic": 40, "pro": 35,
    "enterprise_e1": 30, "enterprise_e2": 28, "enterprise_e3": 25,
}
```

**[billing.py:24-48](../billing.py#L24-L48)** — `_plan_for_business_type()` becomes `_plan_for_tier(tier: str)`. The `business_type` argument is dropped from all pricing paths.

**[billing.py:51-105](../billing.py#L51-L105)** — `pricing_plans()` must return the five tier entries with `included_voice_minutes`, `included_vapi_numbers`, `overage_cents_per_minute`, `max_locations`, `max_users`, and a `features` list matching Section 2.2.

**[billing.py:270](../billing.py#L270)** — the webhook's `plan_id` fallback currently defaults to `MEDICAL_CLINIC_PLAN_ID`. Change to `BASIC_PLAN_ID`.

**[billing.py:112-148](../billing.py#L112-L148)** — `get_subscription()` reads `business_type` to resolve the plan. Change to read the stored `plan_tier`.

**Schema.** Migration 017 already defines a `pricing_plans` table with `included_voice_minutes` — but `billing.py` ignores it and hardcodes everything. Either populate the table and read from it (preferred — it makes allowance changes like this one a data migration rather than a deploy) or drop the table to avoid a misleading second source of truth.

```sql
ALTER TABLE business_subscriptions
    ADD COLUMN plan_tier TEXT NOT NULL DEFAULT 'basic'
        CHECK (plan_tier IN ('basic','pro','enterprise_e1','enterprise_e2','enterprise_e3'));

ALTER TABLE pricing_plans
    ADD COLUMN overage_cents_per_minute INTEGER NOT NULL DEFAULT 40;
```

**Environment variables** — replace in [render.yaml:60-65](../render.yaml#L60-L65) and `.env.example`:

| Remove | Add |
|---|---|
| `LEMONSQUEEZY_MEDICAL_VARIANT_ID` | `LEMONSQUEEZY_BASIC_VARIANT_ID` |
| `LEMONSQUEEZY_DENTAL_VARIANT_ID` | `LEMONSQUEEZY_PRO_VARIANT_ID` |
| `LEMONSQUEEZY_GENERAL_VARIANT_ID` | `LEMONSQUEEZY_ENTERPRISE_VARIANT_ID` |

`create_checkout()` already passes `custom_price`, so the three Enterprise price points can share one variant with the price set per deal.

### 7.2 Build usage metering — blocking for launch

`voice_usage_periods` exists in [migration 017](../supabase/migrations/017_medical_clinic_vapi_billing.sql#L187-L199) with `included_minutes`, `used_seconds`, `warning_sent_at`, and `capped_at`. **No Python code reads or writes it.** Under v1.1 allowances this is no longer just a margin protection — overage is the highest-margin revenue line in the model, and it is currently uncollectable.

The data is already arriving. [main.py:1127-1134](../main.py#L1127-L1134) handles `end-of-call-report` and extracts `durationSeconds` — it is persisted to the call log but never aggregated.

Required work:

1. On each `end-of-call-report`, upsert the current billing period row and increment `used_seconds`.
2. Resolve the period from the Lemon Squeezy `renews_at` anchor so usage periods align with invoicing.
3. At 80% of allowance, send a warning email and stamp `warning_sent_at`.
4. At 100%, stamp `capped_at` and begin accruing billable overage.
5. Push overage to Lemon Squeezy via usage records against a metered subscription item.
6. Surface a usage widget on the dashboard: minutes used, minutes remaining, projected overage.

`included_minutes` currently defaults to 500 — update the default to 2,500 and backfill existing rows to the new tier allowances.

### 7.3 Feature gating

Section 2.2 requires enforcement at the API layer, not just the UI. Add a tier-capability map and a dependency that rejects gated endpoints:

- Number provisioning must check `included_vapi_numbers` against the tier before calling Vapi.
- Location and user creation must check `max_locations` / `max_users`.
- CRM, API, webhook, and SSO endpoints must require an Enterprise tier.
- **New for v1.1:** premium TTS voice selection must be gated to Enterprise. Section 6.1 shows Pro cannot absorb a premium voice stack at $699.

### 7.4 Reduce average call length — direct margin work

Per Section 6.5, this is the highest-leverage engineering task available. Each 1-minute reduction is worth roughly 25% of voice COGS.

- **[vapi_agent.py:377](../vapi_agent.py#L377)** — `maxDurationSeconds` reads `VAPI_MAX_CALL_SECONDS`, currently **600** in [render.yaml:37-38](../render.yaml#L37-L38). A single runaway 10-minute call costs $0.80. Make this per-tier: 420s Basic, 600s Pro, 900s Enterprise.
- **[vapi_agent.py:348-359](../vapi_agent.py#L348-L359)** — tighten the system prompt toward faster resolution. Instruct the assistant to offer the two nearest available slots rather than enumerating availability.
- Review `latency_plans()` at [vapi_agent.py:288-294](../vapi_agent.py#L288-L294) — the 0.2s `voiceSeconds` setting trades responsiveness against interruption handling; verify it is not causing repeated re-prompting.
- Instrument p50 and p90 call duration per business and alert on drift above 4.0 minutes.

### 7.5 Migration of existing customers

Existing plans ($199.99 / $299.99 / $399.99 at 500 minutes) are all below the new Basic price.

- **Grandfather existing subscribers for 12 months** at their current price, but move them onto the new 2,500-minute Basic allowance immediately. This is a straight 5× upgrade for them and costs little — they were capped at 500 minutes and almost certainly under-consuming.
- Give 60 days' written notice before any price change.
- New signups move to the new tiers on release.
- Keep the legacy plan IDs resolvable in `get_subscription()` so grandfathered webhook events do not fail.

### 7.6 Suggested build order

| Priority | Item | Rationale |
|---|---|---|
| **P0** | Usage metering (7.2) | Overage is now the primary margin mechanism |
| **P0** | Tier migration (7.1) | Core of this document |
| **P0** | Premium-voice gating (7.3) | Pro cannot absorb premium TTS at $699 |
| **P1** | Feature gating, remainder (7.3) | Enterprise tiers are unsellable unenforced |
| **P1** | Per-tier call duration caps (7.4) | Immediate margin protection |
| **P2** | Dashboard usage widget | Reduces support load and bill shock |
| **P2** | Customer migration tooling (7.5) | Needed before public launch |
| **P3** | Call-length optimisation (7.4) | Ongoing margin work |

---

## 8. Growth and Profitability Projections

At $0.10/min, 70% utilisation, 60/30/10 mix, blended ARPU $639, blended CM $339.35.

| Clients | MRR | ARR | Variable COGS | Gross profit | Opex | Net/mo | Net margin |
|---|---|---|---|---|---|---|---|
| 10 | $6,390 | $76,680 | $2,997 | $3,393 | $7,699 | −$4,305 | — |
| 25 | $15,975 | $191,700 | $7,491 | $8,483 | $11,260 | −$2,776 | — |
| 50 | $31,950 | $383,400 | $14,983 | $16,967 | $17,870 | −$902 | — |
| **58** | **$37,062** | **$444,744** | **$17,380** | **$19,682** | **$19,672** | **+$9** | **0.0%** |
| 100 | $63,900 | $766,800 | $29,965 | $33,935 | $29,138 | +$4,797 | 7.5% |
| 250 | $159,750 | $1,917,000 | $74,913 | $84,837 | $62,702 | +$22,135 | 13.9% |
| 500 | $319,500 | $3,834,000 | $149,825 | $169,675 | $118,598 | +$51,077 | 16.0% |

### 8.1 Comparison across specifications

| At 500 clients | v1.0 | **v1.1 as requested** | v1.1 with Pro at $899 |
|---|---|---|---|
| MRR | $319,500 | $319,500 | $349,500 |
| Gross profit | $203,630 | $169,675 | $198,175 |
| Net profit/mo | $85,032 | **$51,077** | $79,577 |
| Net margin | 26.6% | **16.0%** | 22.8% |
| Break-even clients | 33 | **58** | 36 |

The $899 Pro price recovers roughly **$28,500/month of profit at 500 clients** and 22 clients of break-even, while keeping the 5,000-minute allowance intact.

### 8.2 Milestones

| Milestone | Clients | Timing at 4 net adds/mo |
|---|---|---|
| Infrastructure break-even | 11 | Month 3 |
| Cash-flow break-even | 58 | Month 14 |
| $1M ARR | 131 | Month 33 |
| $2M ARR | 261 | Month 65 |

Reaching $1M ARR inside 24 months requires roughly 5.5 net adds/month sustained — the primary input to the marketing budget.

---

## 9. Assumptions and Verification Log

### 9.1 Assumptions

| # | Assumption | Value | Confidence | Impact if wrong |
|---|---|---|---|---|
| A1 | Average call duration | 4.0 min | Medium — user-supplied | High. Linear on COGS |
| A2 | Blended voice rate | $0.10/min | Medium | **Critical** under v1.1 — see 5.2 |
| A3 | Allowance utilisation | 70% | Low — no data yet | **Critical**. 100% use puts Pro at 22.6% |
| A4 | Business days/month | 22 | High | Medium |
| A5 | Customer mix | 60/30/10 | Low | Medium |
| A6 | Monthly churn | 4% | Low — no data yet | High on LTV |
| A7 | Storage per call | 1.5 KB | High | Negligible |
| A8 | Requests per call | ~8 | Medium | Low |
| A9 | Lemon Squeezy fee | 5% + $0.50 | High | Low |
| A10 | Weekend call volume | Excluded from base | Medium | Medium |

**A2 and A3 were promoted to critical in v1.1.** With thinner margins the model has far less tolerance for a premium voice stack or high utilisation. A1, A3, and A6 remain directly measurable within 60 days of launch.

### 9.2 Sources

External pricing verified **12 August 2026**:

- [Vapi pricing](https://vapi.ai/pricing) — $0.05/min platform fee, model costs passed through, HIPAA add-on $2,000/mo
- [Supabase pricing](https://supabase.com/pricing) — Pro $25, Team $599, compute tiers, overage rates
- [Supabase HIPAA add-on](https://github.com/orgs/supabase/discussions/35594) — $350/mo, Team plan or above required
- [Render pricing](https://checkthat.ai/brands/render/pricing) — Hobby $0 / Pro $25 / Scale $499 workspace model (April 2026 restructure), Scale required for HIPAA BAA, 20% compute premium
- [Vapi pricing analysis](https://www.layer3labs.io/guides/vapi-pricing) — real all-in per-minute ranges
- [Vapi cost breakdown](https://pxlpeak.com/blog/ai-tools/vapi-pricing-breakdown) — $0.05/min listed vs $0.15–0.40 real-world

Internal sources: [billing.py](../billing.py), [vapi_agent.py](../vapi_agent.py), [render.yaml](../render.yaml), [migration 017](../supabase/migrations/017_medical_clinic_vapi_billing.sql), [CLAUDE.md](../CLAUDE.md).

### 9.3 Revision log

| Version | Date | Change |
|---|---|---|
| 1.0 | 12 Aug 2026 | Initial document. Basic/Pro/Enterprise tiers, full cost model, break-even, implementation plan |
| 1.1 | 12 Aug 2026 | Basic 2,000 → 2,500 min; Pro 3,200 → 5,000 min. Enterprise raised to 7,500 / 11,500 / 17,500 to preserve ladder ordering. All margin, break-even, and projection tables recomputed. New Section 2.5 flagging Pro price decision. v1.0 "Basic volume mismatch" risk resolved and replaced by "Pro margin collapse" |
| 1.3 | 13 Aug 2026 | Basic repriced $499 → $599 at 2,500 minutes (52.6% contribution at full use, up from 44.1%; premium-voice headroom 45% → 74%). Added the $400 one-time onboarding fee and its Lemon Squeezy handling. New Section 2.5.1: at $599 Basic, Pro at $699 becomes the cheapest plan above 2,750 minutes and funnels customers into the lowest-margin tier — the $899 Pro change is now urgent rather than advisory. Pricing is per-business via `business_plans`; these figures are defaults, not fixed tiers |
| 1.2 | 12 Aug 2026 | **Correction:** Section 4.4 overage margins omitted the Lemon Squeezy 5% fee on overage revenue, overstating every tier by ~2.5pp. All five tiers recomputed and now show kept-per-minute alongside margin. Break-even, contribution, and projection tables unaffected — they are driven by base-allowance contribution, not overage. Added Section 4.5, a worked single-client Basic example including fixed-cost allocation by scale; subsequent subsections renumbered |

### 9.4 Open decisions

| # | Decision | Owner | Recommendation |
|---|---|---|---|
| D1 | Pro price at 5,000 min | Founder | **Raise to $899** — now urgent. At Basic $599, Pro $699 undercuts Basic above 2,750 min and pulls customers into the 22.6%-margin tier (Section 2.5.1) |
| D2 | Voice stack for Basic/Pro | Eng | **Lean stack mandatory**; premium TTS gated to Enterprise |
| D3 | HIPAA compliance timing | Founder | **Defer** until 15–20 clinical prospects committed |
| D4 | Annual Pro discount | Founder | **Suspend** until D1 resolved — $0.1165/min effective is below cost at premium voice |

### 9.5 Review schedule

| Cadence | Review |
|---|---|
| Monthly | Actual vs. modelled call duration, utilisation, churn |
| Quarterly | Re-verify all external pricing in Section 3 |
| Quarterly | Recompute break-even against actuals |
| Annually | Full tier and allowance review |
