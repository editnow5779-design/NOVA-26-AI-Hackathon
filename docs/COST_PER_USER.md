# EduCRM — Cost-per-Counsellor Analysis (`₹ / Seat / Month`)

**50-Seat Hackathon Benchmark:** **₹160 / counsellor / month** (**₹59 fixed platform + ₹101 metered comm**)  
**Commercial EdTech CRM Benchmark (LeadSquared / Meritto / Zoho + Dialer & WA Add-ons):** **₹2,500 / seat / month**  
**Savings at 50 Seats:** `₹1,25,000 − ₹8,000 = ₹1,17,000 / mo` = **`₹14,04,000 / year saved` (93.6% cheaper)**

---

## 1. Monthly Breakdown at 50 Seats (India Residency)

| Category | Stack Component | Production Technology | ₹ / Seat / Mo | 50-Seat Monthly Total |
| --- | --- | --- | ---: | ---: |
| **Fixed Platform** | **VPS & PostgreSQL DB** | DigitalOcean BLR1 / AWS Lightsail Mumbai (India Residency) | ₹44 | ₹2,200 |
| **Fixed Platform** | **Zero Trust Network Gate** | Cloudflare Zero Trust Free Tier (≤50 seats) | ₹0 | ₹0 |
| **Fixed Platform** | **Video Counselling Rooms** | Self-Hosted Jitsi Meet (WebRTC, India Relay) | ₹12 | ₹600 |
| **Fixed Platform** | **Cold Audit Storage (≥1 yr)** | Cloudflare R2 / S3 Object Lock (WORM) | ₹3 | ₹150 |
| *Subtotal* | ***Fixed Platform Cost*** | *Shared hardened infra amortized per seat* | ***₹59*** | ***₹2,950*** |
| **Usage-Based Comm** | **WhatsApp Cloud API** | Direct Meta Cloud API (no BSP markup — Oct 2026 INR rates) | ₹30 | ₹1,500 |
| **Usage-Based Comm** | **Voice Telephony (SIP)** | Self-Hosted Asterisk PBX + Indian SIP Trunk | ₹60 | ₹3,000 |
| **Usage-Based Comm** | **Email & DLT SMS** | AWS SES (`ap-south-1`) + Direct DLT SMS Gateway | ₹11 | ₹550 |
| *Subtotal* | ***Usage-Based Comm Cost*** | *Direct carrier/API rates — zero SaaS markup* | ***₹101*** | ***₹5,050*** |
| **TOTAL** | **EduCRM Full Stack** | **Open-Source + Direct-API (Zero License Tax)** | **₹160** | **₹8,000** |

> **Meta WhatsApp India Pricing Note (Oct 1, 2026 INR Rate Card):** ₹0 platform fee, 1,000 free service replies/month per WABA, ₹0.115 per utility/service message, and free 72-hour Click-to-WhatsApp ad conversation windows.

---

## 2. Scaling Economics Table (25 → 250 Seats)

Matches the live **Interactive Cost-per-Counsellor Calculator** in the Manager / DPO Control Tower (`client/src/lib/constants.js`). Above **50 seats**, Zero Trust switches cleanly from Cloudflare's free tier to **Self-Hosted WireGuard + NetBird (Mumbai Relay)** to avoid per-seat SaaS fees.

| Active Seats | VPS & DB (India) | Zero Trust Gate | Jitsi Video | Cold Audit | *Fixed / Seat* | Meta WA | Asterisk SIP | SES / DLT SMS | *Comm / Seat* | **Total / Seat / Mo** | EduCRM / Mo | Commercial SaaS / Mo (`₹2,500`) | **Annual Savings** |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **25 seats** | ₹64 | ₹0 *(CF Free)* | ₹16 | ₹4 | *₹84* | ₹30 | ₹66 | ₹11 | *₹107* | **₹191** | ₹4,775 | ₹62,500 | **₹6,92,700 / yr** |
| **50 seats** | **₹44** | **₹0** *(CF Free)* | **₹12** | **₹3** | ***₹59*** | **₹30** | **₹60** | **₹11** | ***₹101*** | **₹160** | **₹8,000** | **₹1,25,000** | **₹14,04,000 / yr** |
| **100 seats** | ₹30 | ₹14 *(WG + NetBird)* | ₹9 | ₹2 | *₹55* | ₹28 | ₹54 | ₹10 | *₹92* | **₹147** | ₹14,700 | ₹2,50,000 | **₹28,23,600 / yr** |
| **250 seats** | ₹18 | ₹22 *(WG + NetBird)* | ₹6 | ₹2 | *₹48* | ₹26 | ₹48 | ₹10 | *₹84* | **₹132** | ₹33,000 | ₹6,25,000 | **₹71,04,000 / yr** |

---

## 3. Exact 50-Seat Savings Reconciliation
```text
Commercial SaaS (50 seats × ₹2,500/mo)  = ₹1,25,000 / month
EduCRM Stack    (50 seats × ₹160/mo)    =    ₹8,000 / month
-----------------------------------------------------------
Monthly Savings                         = ₹1,17,000 / month
Annual Savings  (₹1,17,000 × 12)        = ₹14,04,000 / year  (93.6% cost reduction)
```
See machine-readable sheet: [docs/cost-per-user.csv](cost-per-user.csv).
