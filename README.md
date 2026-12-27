# EduCRM — Zero-Data-Leakage Admission CRM

**NOVA '26 AI Hackathon Submission — TAWG Creatology (IIM Bangalore)**  
A DPDP-compliant, omnichannel admission counselling CRM purpose-built for Indian online higher-education admissions (**Online MBA, MCA, M.Com, MA, BBA, BCA, B.Com, BA**).

India enrolled **4.5 crore** higher-education students in 2023–24 (AISHE), and every admission starts with a counsellor. Yet conventional EdTech CRMs leak student mobile numbers onto personal phones, permit bulk CSV exports, allow home Wi-Fi logins, and scatter conversations across fragmented dialers and WhatsApp Web tabs. With **DPDP Act, 2023** enforcement arriving on **13 May 2027** (penalties up to **₹250 crore**), **EduCRM closes every leak by architecture — at ₹160/counsellor/month**.

---

## Live Demo

- **Production URL:** [https://nova-26-dakshkorat.vercel.app](https://nova-26-dakshkorat.vercel.app)

### Demo Staff Credentials

| Role | Email | Password | Workspace Access |
| --- | --- | --- | --- |
| **Counsellor** | `ananya@educrm.in` | `EduCRM@2026` | Own assigned queue & 7-channel desk only |
| **Team Lead** | `rohan@educrm.in` | `EduCRM@2026` | 5-stage Kanban, SLA alerts & auto-allocation rules |
| **Manager / DPO** | `meera@educrm.in` | `EduCRM@2026` | Device registry, SHA-256 audit chain & ₹160/seat calculator |

---

## Quick Start (3 Commands — Windows, macOS & Linux)

Uses **`sql.js`** (pure WASM SQLite with serialized atomic file persistence and a 100% PostgreSQL-ready schema) so setup requires **zero C++ build tools** on Windows.

```bash
npm install
npm run seed
npm run dev
```

- **Frontend (Vite + React + Tailwind):** http://localhost:5173
- **Backend API (Express + SSE + Crypto Vault):** http://localhost:4000
- **Automated Security & Invariant Verification Suite:**

```bash
npm run verify
```

---

## Architecture Diagram

```mermaid
flowchart LR
    subgraph EXT["External Student Ingress"]
        FORM["Enquiry Form<br/>(DPDP Consent Checkbox)"]
        WEBHOOK["Inbound WA / Web Chat<br/>(Live Student Simulator)"]
    end

    subgraph EDGE["Zero-Trust Office Gate"]
        GATE["accessGate Middleware<br/>Office IP CIDR + Registered Active Device"]
        RBAC["Row-Level RBAC<br/>Counsellor Own-Queue Isolation<br/>(403 LEAD_OWNERSHIP_DENIED)"]
    end

    subgraph CORE["EduCRM Server Core (Zero Raw PII to Browser)"]
        BLIND["HMAC-SHA256 Blind Index<br/>(Zero-Decrypt Deduplication)"]
        VAULT["AES-256-GCM PII Vault<br/>+ Opaque Token Resolver<br/>(Ephemeral RAM Buffer wipe)"]
        MINOR["DPDP Sec 9 Minor Guard<br/>(Under-18 Outreach Lock)"]
        GW["Single 7-Channel Gateway<br/>Call • WA • SMS • Email<br/>Web Chat • Video • Walk-in"]
        SSE["Authenticated SSE Stream<br/>(GET /api/events/stream)"]
        AUDIT["SHA-256 Hash-Chained<br/>Append-Only Audit Log"]
    end

    subgraph DATA["Persistence (India Residency)"]
        DB[("SQLite (sql.js)<br/>PostgreSQL-16 Ready")]
    end

    subgraph SPA["Enterprise React SPA"]
        UI["Counsellor 3-Pane • Team Lead Kanban<br/>Manager / DPO Control Tower<br/>403 Lockout • Watermark • Print Redaction"]
    end

    FORM -->|POST /api/simulator/enquiry| BLIND --> VAULT --> DB
    WEBHOOK -->|POST /api/simulator/inbound| GW
    SPA -->|"x-simulated-ip • x-device-id<br/>x-user-role • x-user-id"| GATE
    GATE -->|403 UNAUTHORIZED_ACCESS| AUDIT
    GATE -->|Authorized| RBAC
    RBAC -->|403 LEAD_OWNERSHIP_DENIED| AUDIT
    RBAC -->|Authorized| MINOR --> GW
    GW -->|Decrypt in RAM & zero Buffer| VAULT
    GW --> DB
    GW -->|Real-time push| SSE --> UI
    AUDIT --> DB
    MINOR -->|403 MINOR_CONSENT_REQUIRED| AUDIT
```

---

## 100-Point Hackathon Rubric Checklist

| Judging Criterion | Weight | How EduCRM Satisfies It | Live Demo Proof |
| --- | :---: | --- | --- |
| **Data Security** | **30** | AES-256-GCM at rest + HMAC-SHA256 blind-index dedup; zero raw PII in browser JSON (masked strings + `tok_stu_...`); ephemeral RAM `wipeBuffer`; hard office IP CIDR + registered active device gate; strict counsellor row-level RBAC (`403 LEAD_OWNERSHIP_DENIED`); hard `limit <= 25` query cap; `BLOCKED_EXPORT` trap (even for DPO); `Ctrl+P` `#root` redaction + `BLOCKED_PRINT` logging; dynamic diagonal watermark; DPDP Sec 9 under-18 minor lock; tamper-evident SHA-256 hash-chained audit logs with live integrity check. | DevTools Network check → Toggle Home Wi-Fi / Personal Laptop (`403`) → Click **Export Leads** (`403`) → Press `Ctrl+P` → Select minor `Diya Sengupta` → Manager **Demo: Simulate DB Tamper** (`100% → 50%`) → **Restore Valid Chain** → **Verify Chain Integrity**. |
| **One CRM for Every Channel** | **25** | Single gateway (`POST /api/gateway/outbound` & `/inbound`) uniting all **7 channels** — **Call** (SIP office bridge), **WhatsApp** (brochure/DEB-ID/EMI templates), **SMS** (DLT templates), **Email** (brochure attachments), **Web Chat**, **Video** (clickable Jitsi room modal w/ parent invite), and **Walk-in** (front-desk check-in modal) — in one chronological timeline with real-time **SSE** delivery. | Open `Aarav Kulkarni` → inspect all 7 channels → launch SIP Click-to-Call → open Jitsi modal → push inbound WhatsApp from **Student Simulator** & watch instant SSE delivery. |
| **UI Quality** | **15** | Custom enterprise SaaS built from scratch in React, Vite, Tailwind CSS, Lucide React & Recharts: slate sidebar (`#0F172A`), neutral canvas (`#F8FAFC`), royal indigo accent (`#4F46E5`), emerald trust badges, amber minor/SLA warnings, crimson security alerts, crisp Inter typography, zero dead buttons. | Switch cleanly across Counsellor, Team Lead, and Manager / DPO Control Tower views. |
| **Ease of Use** | **15** | Zero-friction 3-pane Counsellor workspace (no tab juggling), auto-resetting channel filter on lead switch, **AI Counsellor Co-Pilot** (*Suggest Follow-up* in EN/HI, human-in-the-loop), instant Role Switcher, drag-and-drop 5-stage Kanban, live-testable Auto-Allocation rules, and interactive **Student Simulator** drawer. | Click **Suggest Follow-up** on English/Hindi leads → drag cards across Team Lead Kanban → run Auto-Allocation Dry-Run Tester. |
| **Cost per User** | **15** | Open-source + direct-API India-resident stack delivers **₹160 / counsellor / month** at 50 seats (**₹59 fixed + ₹101 metered comm**) — **93.6% cheaper** than ₹2,500+/seat commercial EdTech CRMs (**₹14,04,000/year saved** at 50 seats). | Open Manager / DPO → scroll to **Interactive Cost-per-Counsellor Calculator** and adjust seat slider (10–500 seats). |

---

## Automated Security Verification (`npm run verify`)

Every run verifies:
- Zero raw phone numbers, emails, ciphertext, or blind hashes in API payloads.
- `HTTP 403` lockout on Home Wi-Fi IP (`49.36.82.11`), unregistered device (`DEV-PERSONAL-99`), and revoked office device (`DEV-NOI-01`).
- Strict row-level RBAC: counsellor `usr_c_ananya` blocked (`403 LEAD_OWNERSHIP_DENIED`) from reading or messaging `stu_1008` (assigned to `usr_c_vikram`).
- Hard server-side list cap (`limit <= 25`) and locked-down `GET /api/simulator/students` & `GET /api/events/stream`.
- `HTTP 403 BLOCKED_EXPORT` trap (even for Manager/DPO) and `POST /api/security/print-attempt` (`BLOCKED_PRINT`).
- DPDP Minor Guard blocking unverified under-18 outbound calls/messages (`403 MINOR_CONSENT_REQUIRED`).
- HMAC-SHA256 blind-index deduplication & in-memory `Buffer` wipe verification.
- SHA-256 tamper simulation (`valid: false`, compliance score drops `100% → 50%`) and clean restore (`valid: true`).

---

## Submission Deliverables
- **Architecture & Code:** `server/` (Express + `sql.js` + crypto + SSE) & `client/` (React + Vite + Tailwind + Recharts)
- **One-Page DPDP Security Note:** [docs/SECURITY_NOTE.md](docs/SECURITY_NOTE.md)
- **Cost-per-Counsellor Sheet:** [docs/COST_PER_USER.md](docs/COST_PER_USER.md) & [docs/cost-per-user.csv](docs/cost-per-user.csv)
- **3-Minute Live Demo Script:** [docs/DEMO_SCRIPT_3MIN.md](docs/DEMO_SCRIPT_3MIN.md)
