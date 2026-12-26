# EduCRM — Cost-per-Counsellor Sheet (₹ / Seat / Month)

**Target Benchmark:** 50 Active Counsellor Seats (Indian Online Higher-Education Admission Desk)  
**EduCRM Production Stack Cost:** **₹160 / counsellor / month**  
**Commercial SaaS Benchmark (LeadSquared / Meritto / Zoho + Add-ons):** **₹2,500+ / counsellor / month**  
**Savings vs Commercial SaaS:** **93.6% lower cost** (saves **₹14.04 Lakhs / year** at 50 seats)

---

## 1. Line-Item Monthly Cost Breakdown (at 50 Seats)

| Component | Production Technology | Monthly Infra / Usage (50 Seats) | ₹ / Counsellor / Month | Notes |
| --- | --- | ---: | ---: | --- |
| **VPS & Database** | Hetzner / DigitalOcean 4 vCPU, 8 GB RAM (PostgreSQL 16 + Node API + backups) | ₹2,200 | **₹44** | Single hardened Mumbai/Singapore region box handles 50 concurrent desks |
| **Zero Trust Network & Device Gate** | **Cloudflare Zero Trust** (Free tier up to 50 seats) | ₹0 | **₹0** | mTLS, office CIDR policy & SSO identity check |
| **WhatsApp Business API** | **Meta Cloud API** (Direct — zero BSP markup) | ₹1,500 | **₹30** | Covers ~150 template/service conversations per counsellor/mo |
| **Voice Telephony (SIP Bridge)** | **Self-hosted Asterisk PBX + Indian SIP Trunk** | ₹3,000 | **₹60** | Office click-to-call masking with zero personal phone dialouts |
| **Email & DLT SMS** | **AWS SES + Direct DLT SMS Gateway** | ₹550 | **₹11** | Brochures, fee breakdowns, transactional callback SMS |
| **Video Counselling** | **Self-hosted Jitsi Meet** (Docker WebRTC) | ₹600 | **₹12** | Parent-invited video counselling rooms recorded as timeline links |
| **Immutable Audit Cold Storage** | **Cloudflare R2 / S3 Object Lock (WORM)** | ₹150 | **₹3** | Hourly anchored SHA-256 audit chain snapshots |
| **TOTAL** | **EduCRM Open-Source + Direct-API Stack** | **₹8,000 / mo** | **₹160 / seat / mo** | **100% DPDP-compliant, zero third-party data hoarding** |

---

## 2. Economies of Scale Table

| Team Size | VPS / DB | Zero Trust | WhatsApp | SIP Voice | SES / SMS | Jitsi Video | Cold Audit | **Total / Seat / Mo** | Annual Savings vs ₹2,500 SaaS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 seats | ₹140 | ₹0 | ₹30 | ₹75 | ₹11 | ₹35 | ₹8 | **₹299** | ₹2.64 Lakhs |
| 25 seats | ₹72 | ₹0 | ₹30 | ₹66 | ₹11 | ₹18 | ₹4 | **₹201** | ₹6.90 Lakhs |
| **50 seats** | **₹44** | **₹0** | **₹30** | **₹60** | **₹11** | **₹12** | **₹3** | **₹160** | **₹14.04 Lakhs** |
| 100 seats | ₹32 | ₹12 | ₹28 | ₹54 | ₹10 | ₹9 | ₹2 | **₹147** | ₹28.24 Lakhs |
| 250 seats | ₹22 | ₹15 | ₹26 | ₹48 | ₹9 | ₹6 | ₹2 | **₹128** | ₹71.16 Lakhs |

*Note: Interactive calculator in the Manager / DPO Control Tower lets judges drag the seat slider from 10 to 500 seats to inspect live unit economics and compare directly against ₹2,500+ commercial SaaS.*

---

## 3. Why Commercial SaaS Costs 15× More
- **Per-seat licensing tax:** ₹1,500–₹2,200/seat for core CRM + workflow automation.
- **Channel markups:** ₹400–₹800/seat for bundled telephony, WhatsApp BSP margins, and video room plugins.
- **Compliance add-ons:** Dedicated IP restriction, DLP controls, and immutable audit logs are locked behind enterprise annual contracts.
- **Our approach:** Zero proprietary license fees, direct Meta/SIP/SES APIs, and security-by-design built directly into the core gateway.
