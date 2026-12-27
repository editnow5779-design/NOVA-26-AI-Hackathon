# EduCRM — 3-Minute Live Demo Script (`0:00 – 3:00`)

**Preparation (Before Recording / Live Teams Share):**
1. For local demo: run `npm run seed` then `npm run dev` (clean valid chain, 20 seeded leads, 4 under-18 minors).
2. Open **`https://nova-26-dakshkorat.vercel.app`** (or `http://localhost:5173` locally) in Chrome at `100%` zoom, sign in as **Counsellor (`ananya@educrm.in` / `EduCRM@2026`)** on **`Office LAN (10.24.0.15)`** and **`DEV-GGN-01`**.
3. Open **Chrome DevTools → Network** (filter: `Fetch/XHR`) in a compact bottom pane for the first 35 seconds, then collapse it for clean visuals.

---

## `0:00 – 0:25` • Problem & DPDP May 2027 Hook
- **Visual:** EduCRM Counsellor 3-Pane Workspace (`Aarav Kulkarni` selected).
- **Narration:**
  > *"India enrolled 4.5 crore higher-education students in 2023–24, and every online MBA or BCA admission starts with a counsellor. Today, those teams copy phone numbers onto personal phones, export Excel lead sheets, log in from home Wi-Fi, and split calls, WhatsApp, and email across five tools. On **13 May 2027**, the **DPDP Act** takes effect with penalties up to **₹250 crore**. This is **EduCRM** — zero data leakage by architecture, all 7 channels in one timeline, for just **₹160 per counsellor per month**."*

---

## `0:25 – 1:15` • Pillar 1: Zero Data Leakage Security Proof *(30% Weight)*
- **`0:25–0:38` (Zero Raw PII in Network):** Click `Aarav Kulkarni` → show the Network JSON response for `/api/students/stu_1001`.
  - **Say:** *"Every phone and email is encrypted at rest with AES-256-GCM. Look at Chrome DevTools — only masked strings (`+91 ••••••4321`) and an opaque `tok_stu_...` token ever leave the server. Copy, selection, and diagonal watermarking protect what's on screen."*
- **`0:38–0:52` (Office IP & Device Gate):** Collapse DevTools. In the top **Security Simulator Bar**, click **`Home Wi-Fi (49.36.82.11)`** → full-screen **`403 ACCESS DENIED`**. Click **Switch Back**. Optionally switch Device to **`Unregistered Personal Laptop`** → instant **`403`**, then restore **`DEV-GGN-01`**.
  - **Say:** *"Open from home Wi-Fi or a personal laptop? Instant server-side HTTP 403 lockout — logged immediately in our audit chain. And row-level RBAC locks every counsellor strictly to their own queue."*
- **`0:52–1:05` (Anti-Exfiltration & Print Redaction):** Click **`Export Leads`** in the header → crimson **`HTTP 403 • BLOCKED_EXPORT`** modal appears confirming the blocked attempt, logged device/IP, and audit entry. Dismiss it and briefly press **`Ctrl+P`** → show `#root` completely hidden behind the red DPDP print-restriction notice (cancel print modal).
  - **Say:** *"Bulk exports return HTTP 403 even for a Manager/DPO, and Ctrl+P redacts every record while logging a `BLOCKED_PRINT` alert."*
- **`1:05–1:15` (DPDP Sec 9 Minor Guard):** Click **`Diya Sengupta`** (Age 17, Class 12) in the left queue → highlight the amber lock banner and disabled bottom composer buttons.
  - **Say:** *"Under-18 applicants are automatically locked under DPDP Section 9 — both in the UI and with HTTP 403 at the backend gateway — until Verifiable Parental Consent is recorded."*

---

## `1:15 – 2:00` • Pillar 2: Unified 7-Channel Gateway & Live SSE *(25% Weight)*
- **`1:15–1:25` (All 7 Channels in One Timeline):** Click back to **`Aarav Kulkarni`** (notice the timeline channel filter auto-resets to **All Channels**). Scroll past Call, WhatsApp, SMS, Email, Web Chat, Video, and Walk-in cards.
- **`1:25–1:38` (SIP Call & Jitsi Video Modal):** Click the **Call** tab → start **Click-to-Call Desk Bridge** briefly (show *Connecting → Connected live timer* → End). Then click the magenta Jitsi badge on the Video timeline card to open the in-app **Video Counselling Room** modal showing *Parent Invited* and *"Zero Personal Phone Numbers Shared"*. Close modal.
- **`1:38–1:48` (WhatsApp Template + AI Co-Pilot):** Switch to **WhatsApp** tab → click **`Suggest Follow-up`** (AI Co-Pilot generates contextual draft) → click **Send**.
- **`1:48–2:00` (Live Student Simulator + SSE + Dedup):** Open **`Student Simulator`** drawer:
  - Push an **Inbound WhatsApp** message as `Aarav Kulkarni` → watch it appear **instantly via SSE** (no polling!).
  - Switch to **New Enquiry**, enter existing phone **`9820144321`**, check DPDP consent, submit → highlight **"Existing lead detected via encrypted blind index!"** (HMAC-SHA256 deduplication without decrypting DB!). Close drawer.

---

## `2:00 – 2:35` • Team Lead & Manager / DPO Control Tower *(UI 15% + Ease of Use 15%)*
- **`2:00–2:12` (Team Lead View):** Click **Sign Out** in the sidebar footer → on the Login screen use 1-click fill for **Team Lead (`rohan@educrm.in` / `EduCRM@2026`)** and sign in → show SLA breach alerts, drag or click-move a card on the **5-stage Kanban**, and click **Test Route** in **Auto-Allocation Rules** (`Online MBA` + `HI` → instant rationale!).
- **`2:12–2:35` (Manager / DPO Tamper Detection Demo):** Click **Sign Out** → use 1-click fill for **Manager / DPO (`meera@educrm.in` / `EduCRM@2026`)** and sign in → note `100%` DPDP Compliance Score, Blocked Exfiltration counter (`BLOCKED_EXPORT` + `BLOCKED_PRINT` alerts), and **1-click Device Registry**. Click **`Demo: Simulate DB Tamper`** → red **`BROKEN CHAIN at Seq #3`** banner appears and **Compliance Score drops `100% → 50%`**. Click **`Restore Valid Chain`** → **`VALID CHAIN`** green banner returns and score bounces back to **`100%`**.

---

## `2:35 – 3:00` • ₹160 / Counsellor / Month Economics & Closing *(Cost 15%)*
- **Visual:** Scroll to the **Interactive Cost-per-Counsellor Calculator** (pre-loaded at **50 seats**).
- **Narration:**
  > *"And we do all of this for **₹160 per counsellor per month** at 50 seats — **₹59 fixed India-hosted infra** (DigitalOcean/Lightsail Mumbai, Cloudflare Zero Trust free tier, self-hosted Jitsi, WORM audit storage) plus **₹101 direct carrier usage** (Meta Oct 2026 India INR WhatsApp rates, Asterisk SIP trunk, AWS SES/DLT SMS). Compared to ₹2,500 commercial CRMs, that's **`₹14,04,000` saved every year** — 93.6% cheaper. Slide up to 250 seats and WireGuard + NetBird drops it to **₹132/seat**. Zero leaks, all 7 channels, DPDP-ready today. Thank you!"*
