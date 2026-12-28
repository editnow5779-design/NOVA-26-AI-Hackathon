export const STAGES = [
  { id: 'new_inquiry', label: 'New Inquiry', short: 'New', color: 'bg-zinc-50 text-zinc-700 border-zinc-200', dot: 'bg-zinc-400' },
  { id: 'counselling_call', label: 'Counselling Call', short: 'Counselling', color: 'bg-indigo-50/70 text-indigo-700 border-indigo-200/70', dot: 'bg-indigo-500' },
  { id: 'ugc_deb_shortlisted', label: 'UGC-DEB Shortlisted', short: 'Shortlisted', color: 'bg-zinc-50 text-zinc-700 border-zinc-200', dot: 'bg-sky-500' },
  { id: 'portal_applied_deb_id', label: 'Portal Applied / DEB-ID', short: 'DEB-ID', color: 'bg-amber-50/70 text-amber-800 border-amber-200/70', dot: 'bg-amber-500' },
  { id: 'enrolled', label: 'Enrolled', short: 'Enrolled', color: 'bg-emerald-50/70 text-emerald-800 border-emerald-200/70', dot: 'bg-emerald-500' },
];

export const STAGE_MAP = Object.fromEntries(STAGES.map((s) => [s.id, s]));

export const CHANNELS = [
  { id: 'call', label: 'Calls', short: 'Call', color: 'text-violet-700 bg-violet-50 border-violet-200' },
  { id: 'whatsapp', label: 'WhatsApp', short: 'WA', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { id: 'sms', label: 'SMS', short: 'SMS', color: 'text-sky-700 bg-sky-50 border-sky-200' },
  { id: 'email', label: 'Email', short: 'Email', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { id: 'web_chat', label: 'Web Chat', short: 'Chat', color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
  { id: 'video', label: 'Video', short: 'Video', color: 'text-fuchsia-700 bg-fuchsia-50 border-fuchsia-200' },
  { id: 'walk_in', label: 'Walk-in', short: 'Walk-in', color: 'text-amber-700 bg-amber-50 border-amber-200' },
];

export const CHANNEL_MAP = Object.fromEntries(CHANNELS.map((c) => [c.id, c]));

export const COURSES = [
  'Online MBA',
  'Online MCA',
  'Online M.Com',
  'Online MA',
  'Online BBA',
  'Online BCA',
  'Online B.Com',
  'Online BA',
];

export const SOURCES = ['Meta Ad', 'Website', 'Shiksha', 'Walk-in'];

export const UNIVERSITY_CATALOG = [
  {
    id: 'manipal',
    name: 'Manipal University Jaipur (Online)',
    naac: 'A+',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online MCA', 'Online M.Com', 'Online BBA', 'Online BCA', 'Online B.Com'],
    feePerSem: '₹22,500 – ₹43,750',
    emiPerMonth: '₹3,750',
    debReady: true,
    highlight: 'Coursera included • Strong placement cell',
  },
  {
    id: 'amity',
    name: 'Amity University Online',
    naac: 'A+',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online MCA', 'Online MA', 'Online BBA', 'Online BCA', 'Online B.Com', 'Online BA'],
    feePerSem: '₹24,750 – ₹49,750',
    emiPerMonth: '₹4,125',
    debReady: true,
    highlight: 'QS-ranked online MBA • Dual specialization',
  },
  {
    id: 'jain',
    name: 'JAIN Online University',
    naac: 'A++',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online MCA', 'Online M.Com', 'Online BBA', 'Online B.Com'],
    feePerSem: '₹21,000 – ₹42,000',
    emiPerMonth: '₹3,500',
    debReady: true,
    highlight: '70+ electives • Weekend live masterclasses',
  },
  {
    id: 'lpu',
    name: 'LPU Online',
    naac: 'A++',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online MCA', 'Online M.Com', 'Online MA', 'Online BBA', 'Online BCA', 'Online B.Com', 'Online BA'],
    feePerSem: '₹17,500 – ₹38,000',
    emiPerMonth: '₹2,916',
    debReady: true,
    highlight: 'High ROI fees • Industry capstone projects',
  },
  {
    id: 'cu',
    name: 'Chandigarh University Online',
    naac: 'A+',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online MCA', 'Online MA', 'Online BBA', 'Online BCA', 'Online BA'],
    feePerSem: '₹20,500 – ₹41,250',
    emiPerMonth: '₹3,438',
    debReady: true,
    highlight: 'Harvard Business case packs • EMI support',
  },
  {
    id: 'symbiosis',
    name: 'Symbiosis SSODL',
    naac: 'A++',
    level: ['PG', 'UG'],
    courses: ['Online MBA', 'Online BBA', 'Online B.Com'],
    feePerSem: '₹35,000 – ₹62,500',
    emiPerMonth: '₹5,200',
    debReady: true,
    highlight: 'Premier management brand • Alumni network',
  },
];

export const DEMO_TOUR_STEPS = [
  {
    id: 'zero-pii',
    title: '1. Zero Raw PII in Browser',
    description: 'Every phone and email stays AES-256-GCM encrypted at rest. Browser payloads carry only masked strings (+91 ••••••4321) and opaque tok_stu_... tokens.',
    ctaLabel: 'Open Counsellor Desk',
    action: 'view_counsellor',
  },
  {
    id: 'office-gate',
    title: '2. Zero-Trust Network & Device Gate',
    description: 'Switch to Home Wi-Fi (49.36.82.11) or Personal Laptop to trigger a real HTTP 403 ACCESS DENIED lockout — instantly audit-logged.',
    ctaLabel: 'Simulate Home Wi-Fi (403)',
    action: 'simulate_wifi_403',
  },
  {
    id: 'export-dlp',
    title: '3. Bulk Export & Print Redaction',
    description: 'Click Export to verify HTTP 403 BLOCKED_EXPORT fires even for Manager/DPO. Pressing Ctrl+P redacts student data and logs BLOCKED_PRINT.',
    ctaLabel: 'Test Export Block (403)',
    action: 'test_export_403',
  },
  {
    id: 'minor-dpdp',
    title: '4. DPDP Sec. 9 & Unbundled Consent',
    description: 'Inspect unbundled purpose toggles, EN/HI Sec. 5 notice preview, Rule 10 verifiable parental consent, and 1-click consent withdrawal / erasure.',
    ctaLabel: 'Open Student Simulator',
    action: 'open_simulator',
  },
  {
    id: 'student-portal',
    title: '5. Public Student Program Portal',
    description: 'Compare 6 UGC-DEB entitled Indian online universities and submit an encrypted callback request that auto-allocates straight to #1 in the queue.',
    ctaLabel: 'Open Student Portal',
    action: 'open_portal',
  },
  {
    id: 'ai-copilot',
    title: '6. AI Co-Pilot & 7-Channel Gateway',
    description: 'Check the right inspector for Zero-PII Intent Score (0–100), Thread Summary, and Next-Best Action — plus EN/HI follow-up drafting across all 7 channels.',
    ctaLabel: 'Open Command Palette (⌘K)',
    action: 'open_cmd',
  },
  {
    id: 'tamper-chain',
    title: '7. SHA-256 Audit Chain & ₹160/seat Economics',
    description: 'Sign in as Manager / DPO (meera@educrm.in) to run "Demo: Simulate DB Tamper" (score drops 100% → 50%) and adjust the ₹160/seat calculator.',
    ctaLabel: 'Open Manager / DPO',
    action: 'view_dpo',
  },
];

export const WA_TEMPLATES = [
  {
    code: 'WA_UGC_BROCHURE',
    title: 'UGC-DEB University Brochure',
    build: (student) =>
      student.language === 'HI'
        ? `नमस्ते ${student.full_name.split(' ')[0]} जी! ${student.course_interest} के लिए UGC-DEB मान्यता प्राप्त विश्वविद्यालयों का ब्रोशर, NAAC ग्रेड और प्लेसमेंट विवरण साझा किया जा रहा है।`
        : `Hi ${student.full_name.split(' ')[0]}! Here is our curated UGC-DEB approved ${student.course_interest} University Brochure comparing NAAC grades, live lecture schedules, and career support.`,
  },
  {
    code: 'WA_DEBID_GUIDE',
    title: 'DEB-ID Step-by-Step Guide',
    build: (student) =>
      student.language === 'HI'
        ? `नमस्ते ${student.full_name.split(' ')[0]} जी, ${student.course_interest} प्रवेश के लिए अनिवार्य DEB-ID बनाने के 3 आसान चरण: (1) ABC ID बनाएँ (2) UGC-DEB पोर्टल पर लॉगिन करें (3) ईमेल/मोबाइल सत्यापित करें। कोई भी मदद चाहिए तो बताएँ!`
        : `Hi ${student.full_name.split(' ')[0]}, here is your 3-step DEB-ID guide for ${student.course_interest}: (1) Create DigiLocker ABC ID (2) Log in to UGC-DEB Portal (3) Verify & download DEB-ID. Reply if you'd like a 5-min screen-share!`,
  },
  {
    code: 'WA_FEE_EMI',
    title: 'Fee & EMI Breakdown',
    build: (student) =>
      student.language === 'HI'
        ? `नमस्ते ${student.full_name.split(' ')[0]} जी, ${student.course_interest} की सेमेस्टर फीस ₹22,000–₹42,000 के बीच है और ₹3,500/माह से नो-कॉस्ट EMI विकल्प उपलब्ध है। क्या मैं आपकी पसंदीदा यूनिवर्सिटी का तुलनात्मक शीट भेजूँ?`
        : `Hi ${student.full_name.split(' ')[0]}, here is the ${student.course_interest} Fee & EMI breakdown: ₹22,000–₹42,000 per semester with zero-cost EMI starting at ~₹3,500/month. Early-bird scholarship waiver applies this week.`,
  },
];

export const SMS_TEMPLATES = [
  {
    code: 'SMS_DLT_CALLBACK',
    dltTemplateId: '1107168923410092',
    title: 'Callback Confirmation (DLT)',
    build: (student) =>
      `Hi ${student.full_name.split(' ')[0]}, your EduCRM counselling callback for ${student.course_interest} is confirmed. Our advisor will call from the official desk line. -EDUCRM`,
  },
  {
    code: 'SMS_DLT_PORTAL',
    dltTemplateId: '1107168923410118',
    title: 'DEB-ID Portal Link (DLT)',
    build: (student) =>
      `EduCRM: Complete your ${student.course_interest} UGC-DEB & DEB-ID step securely on the official portal. Contact your desk advisor for help. -EDUCRM`,
  },
];

export const EMAIL_ATTACHMENTS = [
  'UGC-DEB_Comparison_2026.pdf',
  'EMI_ZeroCost_Schedule.pdf',
  'DEB-ID_Walkthrough_Guide.pdf',
  'Scholarship_Criteria.pdf',
];

export const ROLE_META = {
  counsellor: {
    id: 'counsellor',
    label: 'Counsellor',
    userId: 'usr_c_ananya',
    userName: 'Ananya Sharma',
    subtitle: 'Admission Desk',
    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
  team_lead: {
    id: 'team_lead',
    label: 'Team Lead',
    userId: 'usr_tl_rohan',
    userName: 'Rohan Malhotra',
    subtitle: 'Pipeline & Routing',
    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
  manager_dpo: {
    id: 'manager_dpo',
    label: 'Manager / DPO',
    userId: 'usr_dpo_meera',
    userName: 'Meera Iyer',
    subtitle: 'Compliance & Audit',
    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
};

export const NETWORK_OPTIONS = [
  { id: 'office', label: 'Gurgaon HQ LAN (10.24.0.15)', short: 'Office LAN', ip: '10.24.0.15', allowed: true },
  { id: 'noida', label: 'Noida Branch LAN (10.25.0.22)', short: 'Noida LAN', ip: '10.25.0.22', allowed: true },
  { id: 'home', label: 'Home Wi-Fi (49.36.82.11 — Blocked)', short: 'Home Wi-Fi', ip: '49.36.82.11', allowed: false },
];

export const DEVICE_OPTIONS = [
  { id: 'DEV-GGN-01', label: 'DEV-GGN-01 — Desk 01 (Gurgaon HQ)', allowed: true },
  { id: 'DEV-GGN-02', label: 'DEV-GGN-02 — Desk 02 (Gurgaon HQ)', allowed: true },
  { id: 'DEV-NOI-01', label: 'DEV-NOI-01 — Noida Pod 04', allowed: true },
  { id: 'DEV-MGR-01', label: 'DEV-MGR-01 — DPO Workstation', allowed: true },
  { id: 'DEV-PERSONAL-99', label: 'Unregistered Personal Laptop', allowed: false },
];

/**
 * Exact Cost-per-Counsellor Model (₹ / seat / month)
 * Calibrated to EXACTLY ₹160 / counsellor / month at 50 seats:
 *   44 (VPS/DB) + 0 (Cloudflare Zero Trust) + 30 (Meta WA) + 60 (Asterisk SIP)
 *   + 11 (SES/SMS) + 12 (Self-hosted Jitsi) + 3 (Cold Audit Storage) = ₹160
 */
export function calculateSeatEconomics(seats) {
  const s = Math.max(10, Number(seats || 50));
  const scale = 50 / s;

  const vps = Math.round(44 * Math.pow(scale, 0.55));
  const zeroTrust = s <= 50 ? 0 : Math.round(((s - 50) / s) * 28); // Free tier up to 50 seats
  const whatsapp = s <= 50 ? 30 : Math.max(24, Math.round(30 * Math.pow(scale, 0.08)));
  const sipVoice = Math.max(44, Math.round(60 * Math.pow(scale, 0.14)));
  const sesSms = s >= 100 ? 10 : 11;
  const jitsi = Math.max(6, Math.round(12 * Math.pow(scale, 0.45)));
  const coldAudit = Math.max(2, Math.round(3 * Math.pow(scale, 0.3)));

  // Lock exact prompt figures at 50 seats
  const items =
    s === 50
      ? [
          { key: 'vps', label: 'VPS & PostgreSQL DB', tech: 'DigitalOcean BLR1 / AWS Lightsail Mumbai (India Residency)', cost: 44, color: '#4F46E5' },
          { key: 'zt', label: 'Zero Trust Network Gate', tech: 'Cloudflare Zero Trust Free Tier (≤50 seats)', cost: 0, color: '#059669' },
          { key: 'wa', label: 'WhatsApp Cloud API', tech: 'Direct Meta API (no BSP)', cost: 30, color: '#10B981' },
          { key: 'sip', label: 'Voice Telephony (SIP)', tech: 'Asterisk + Indian SIP', cost: 60, color: '#6366F1' },
          { key: 'ses', label: 'Email & DLT SMS', tech: 'AWS SES + Direct DLT', cost: 11, color: '#0EA5E9' },
          { key: 'jitsi', label: 'Video Counselling Rooms', tech: 'Self-hosted Jitsi Meet', cost: 12, color: '#8B5CF6' },
          { key: 'audit', label: 'Cold Audit Storage', tech: 'R2 / S3 Object Lock', cost: 3, color: '#64748B' },
        ]
      : [
          { key: 'vps', label: 'VPS & PostgreSQL DB', tech: 'DigitalOcean BLR1 / AWS Lightsail Mumbai (India Residency)', cost: vps, color: '#4F46E5' },
          {
            key: 'zt',
            label: 'Zero Trust Network Gate',
            tech: s <= 50 ? 'Cloudflare Zero Trust Free Tier (≤50 seats)' : 'Self-Hosted WireGuard + NetBird (Mumbai Relay)',
            cost: zeroTrust,
            color: '#059669',
          },
          { key: 'wa', label: 'WhatsApp Cloud API', tech: 'Direct Meta API (no BSP)', cost: whatsapp, color: '#10B981' },
          { key: 'sip', label: 'Voice Telephony (SIP)', tech: 'Asterisk + Indian SIP', cost: sipVoice, color: '#6366F1' },
          { key: 'ses', label: 'Email & DLT SMS', tech: 'AWS SES + Direct DLT', cost: sesSms, color: '#0EA5E9' },
          { key: 'jitsi', label: 'Video Counselling Rooms', tech: 'Self-hosted Jitsi Meet', cost: jitsi, color: '#8B5CF6' },
          { key: 'audit', label: 'Cold Audit Storage', tech: 'R2 / S3 Object Lock', cost: coldAudit, color: '#64748B' },
        ];

  const perSeat = items.reduce((acc, i) => acc + i.cost, 0);
  const commercialSaas = 2500;
  const monthlyEdu = perSeat * s;
  const monthlySaas = commercialSaas * s;
  const monthlySavings = monthlySaas - monthlyEdu;
  const annualSavings = monthlySavings * 12;
  const savingsPct = Math.round(((commercialSaas - perSeat) / commercialSaas) * 1000) / 10;

  return { seats: s, items, perSeat, commercialSaas, monthlyEdu, monthlySaas, monthlySavings, annualSavings, savingsPct };
}
