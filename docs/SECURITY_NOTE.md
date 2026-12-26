# EduCRM — One-Page DPDP Security & Zero-Leakage Note

**NOVA '26 AI Hackathon • TAWG Creatology** | **Anchor:** DPDP Act, 2023 & DPDP Rules, 2025 (**Enforcement: 13 May 2027**)

---

## Executive Architecture Summary
Indian admission desks lose student data through personal-phone dialouts, bulk CSV exports, unmanaged home Wi-Fi logins, and fragmented communication tools. **EduCRM enforces Zero Data Leakage at the API and gateway layer** — raw phone numbers and emails never reach the browser, unauthorized endpoints fail closed with `HTTP 403`, and every sensitive action is chained in a tamper-evident SHA-256 audit log.

---

## Regulatory Mapping: DPDP Act, 2023 & DPDP Rules, 2025

### 1. Rule 6(1) — Reasonable Security Safeguards *(Penalty: up to ₹250 Crore)*
| Safeguard Requirement | EduCRM Control Implemented | Code / Verification Proof |
| --- | --- | --- |
| **Encryption & Tokenization** | Student phones, emails & guardian numbers encrypted at rest with **`AES-256-GCM`** (`iv:authTag:ciphertext`). Deduplication runs purely on **`HMAC-SHA256` blind indexes** without decrypting records. APIs return **only masked strings** (`+91 ••••••4321`, `a•••@gmail.com`) and opaque **`tok_stu_...`** tokens. | `server/security/crypto.js` • 0 plaintext PII bytes in `educrm.sqlite` or Chrome DevTools JSON. |
| **Ephemeral In-Memory Processing** | The single 7-channel gateway resolves `contact_token` into a temporary Node `Buffer`, dispatches to the provider adapter, and **explicitly zeroes memory (`buf.fill(0)`)** in a `finally` block. | `server/services/gateway.js` (`wipeBuffer`) • `memoryWipeVerified: true`. |
| **Access & Device Binding** | Every internal `/api/*`, simulator directory, and **SSE stream** validates **(a)** authorized office LAN CIDR (`allowed_ips`), **(b)** active registered device ID (`office_devices`), and **(c)** role header. Unregistered/revoked devices & home Wi-Fi return **`HTTP 403`**. Production maps cleanly to **Cloudflare Zero Trust mTLS** (≤50 seats) or **WireGuard + NetBird** (>50 seats). | `server/security/accessGate.js` • 1-click **Revoke Device** locks out instantly. |
| **Row-Level Isolation (RBAC)** | Counsellors can **only** view, edit, or message leads where `assigned_counsellor_id === req.auth.userId`. Cross-counsellor attempts return **`HTTP 403 (LEAD_OWNERSHIP_DENIED)`** and emit a critical audit alert. | `server/routes/students.js` & `gateway.js` • UI enforces `My Queue Only (RBAC)`. |
| **Anti-Exfiltration & DLP** | Hard server-side query cap (`limit <= 25`); bulk export endpoint unconditionally returns **`HTTP 403 (BLOCKED_EXPORT)`** even for Manager/DPO; **`Ctrl+P` / `@media print` hides `#root`** completely and logs **`BLOCKED_PRINT`** via `beforeprint`; diagonal session watermark (`Name • Device • Time`) + copy/selection blocking deter phone-camera leaks. | `server/routes/students.js`, `security.js`, `client/src/index.css`. |
| **Auditability & 1-Year Retention** | Append-only `audit_logs` stores `prev_hash` → `entry_hash` (`SHA-256`) serialized via write lock, with server-side 30s `PROFILE_VIEW` dedup (zero client bypass flags). Anchored hourly to **Cloudflare R2 / S3 Object Lock (WORM)** for ≥1-year immutable retention per Rule 6(1). | `server/security/audit.js` • Live **Verify Chain Integrity** button. |

---

### 2. Section 9 & Rule 10 — Under-18 Children's Data *(Penalty: up to ₹200 Crore)*
- **Automatic Minor Flagging:** UG/Class 12 applicants with `age < 18` are flagged `is_minor = 1` with `parental_consent_status = 'pending'`.
- **Hard Server-Side Outreach & Stage Lock:** Both the omnichannel gateway (`call`, `whatsapp`, `sms`, `email`, `video`, `web_chat`) and pipeline progression (`Portal Applied / DEB-ID`, `Enrolled`) return **`HTTP 403 (MINOR_CONSENT_REQUIRED)`** until Verifiable Parental Consent is recorded. The Counsellor UI mirrors this by visually disabling composer inputs and action buttons with an amber DPDP Sec. 9 lock banner.
- **Verifiable Parental Consent Workflow:** Records guardian name, relation, verification method (*OTP + DigiLocker virtual token mock / Signed PDF / Video KYC*), and **`AES-256-GCM` encrypted** guardian mobile number before audit-logging `CONSENT_VERIFIED` and unlocking outreach.

---

### 3. Rule 7 — Breach Detection & 72-Hour DPB Notification Readiness
- **Real-Time Threat Stream:** Authenticated SSE pushes `critical`/`warning` events (`UNAUTHORIZED_ACCESS`, `BLOCKED_EXPORT`, `BLOCKED_PRINT`, `MINOR_OUTREACH_BLOCKED`, `DEVICE_REVOKED`) directly to Manager/DPO listeners.
- **Cryptographic Tamper Detection:** `GET /api/audit/verify` recomputes every SHA-256 link from `GENESIS` to head. Any direct SQLite row mutation immediately flags `valid: false`, identifies the exact broken **`Seq #`**, and **drops the live DPDP Compliance Score by 50 points** — giving the DPO deterministic incident evidence for rapid 72-hour Data Protection Board (DPB) reporting.

---

*Data Residency: India (DigitalOcean BLR1 / AWS Lightsail Mumbai) • PostgreSQL 16-ready schema • Production KMS key rotation & S3 Object Lock ready.*
