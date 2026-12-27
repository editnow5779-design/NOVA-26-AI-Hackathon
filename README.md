# EduCRM — Admission Counselling Platform

A DPDP-compliant, omnichannel admission counselling CRM engineered for **TAWG Creatology** and Indian online higher-education admissions (**Online MBA, MCA, M.Com, MA, BBA, BCA, B.Com, BA**). Built around **DPDP Act 2023** safeguards, **UGC-DEB** verification checklists, and **DEB-ID** enrollment tracking.

Conventional EdTech CRMs expose raw student phone numbers to personal devices, allow bulk spreadsheet exports, permit logins from untrusted networks, and scatter conversations across disconnected dialers and messaging tools. **EduCRM enforces zero data leakage at the architecture layer** while unifying every student touchpoint in one workspace for **₹160/counsellor/month**.

---

## Live Production Deployment

- **App URL:** [https://nova-26-dakshkorat.vercel.app](https://nova-26-dakshkorat.vercel.app)

### Test Accounts

| Role | Email | Password | Access Scope |
| --- | --- | --- | --- |
| **Counsellor** | `ananya@educrm.in` | `EduCRM@2026` | Own assigned queue & 7-channel counselling desk |
| **Team Lead** | `rohan@educrm.in` | `EduCRM@2026` | 5-stage Kanban, SLA alerts & auto-allocation rules |
| **Manager / DPO** | `meera@educrm.in` | `EduCRM@2026` | Device registry, SHA-256 audit chain & cost calculator |

> Hosted on Vercel (Vite SPA + Express serverless API with auto-seeded ephemeral SQLite). Each cold start initializes 20 synthetic leads, 4 registered office devices, and a valid hash-chained audit trail.

---

## Core Capabilities

- **Security & DPDP Compliance:** AES-256-GCM PII encryption at rest, HMAC-SHA256 blind-index deduplication, zero raw PII in browser payloads (masked strings + opaque `tok_stu_...` tokens), ephemeral RAM buffer wiping, Office LAN CIDR + registered Device Registry gate (`HTTP 403`), DPDP Section 9 under-18 minor outreach guard, hard-blocked bulk exports (`403 BLOCKED_EXPORT`), print redaction (`BLOCKED_PRINT`), dynamic diagonal watermarking, and SHA-256 hash-chained audit logs.
- **Unified 7-Channel Gateway:** Call (SIP desk bridge), WhatsApp, DLT SMS, Email, Web Chat, Jitsi Video Rooms, and Walk-in check-ins routed through a single server-side gateway into one chronological timeline with real-time updates (SSE with serverless fallback) and an EN/HI AI follow-up co-pilot.
- **Role-Based Workspaces & UI:** Dedicated staff sign-in enforcing strict Counsellor, Team Lead (5-stage Kanban, SLA alerts, auto-allocation rules), and Manager/DPO (device/CIDR registry, tamper-evident audit verification, cost calculator) workspaces, plus Light / Dark / System themes and a `Ctrl+K` Command Palette.
- **Unit Economics:** Open-source + direct-API India-hosted stack operating at **₹160/counsellor/month** at 50 seats — **93.6% cheaper** than ₹2,500+/seat commercial CRMs (**₹14,04,000/year saved**).

---

## System Architecture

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

## Local Setup (Quick Start)

Uses **`sql.js`** (pure WASM SQLite with file persistence and a PostgreSQL-ready schema), requiring zero C++ build tools on Windows, macOS, or Linux.

```bash
npm install
npm run seed
npm run dev
```

- **Frontend (Vite + React + Tailwind):** http://localhost:5173
- **Backend API (Express + SSE + Crypto Vault):** http://localhost:4000
- **Security & Invariant Verification Suite:**

```bash
npm run verify
```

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
- Staff login enforcement (`403` unauthorized device/IP, `401` invalid password, `200` valid session, `200` logout audit entry).

---

## Documentation

- **DPDP Security Architecture Note:** [docs/SECURITY_NOTE.md](docs/SECURITY_NOTE.md)
- **Cost-per-Counsellor Breakdown:** [docs/COST_PER_USER.md](docs/COST_PER_USER.md) & [docs/cost-per-user.csv](docs/cost-per-user.csv)
