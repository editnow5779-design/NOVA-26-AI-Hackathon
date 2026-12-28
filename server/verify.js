/**
 * Automated Security & Functional Invariant Verification Suite
 * Run while `npm run dev:server` (or `npm run dev`) is running: `npm run verify`
 */
const BASE = process.env.API_URL || 'http://localhost:4000';

const OFFICE_HEADERS = {
  'Content-Type': 'application/json',
  'x-simulated-ip': '10.24.0.15',
  'x-device-id': 'DEV-GGN-01',
  'x-user-role': 'counsellor',
  'x-user-id': 'usr_c_ananya',
};

const DPO_HEADERS = {
  ...OFFICE_HEADERS,
  'x-user-role': 'manager_dpo',
  'x-user-id': 'usr_dpo_meera',
};

const RAW_PII_PATTERNS = [
  /9820144321/,
  /9830157712/,
  /9845092310/,
  /aarav\.kulkarni@gmail\.com/i,
  /diya\.sengupta@yahoo\.in/i,
  /phone_encrypted/,
  /email_encrypted/,
  /phone_blind_hash/,
];

function assert(cond, msg) {
  if (!cond) {
    console.error(`❌ FAIL: ${msg}`);
    process.exitCode = 1;
    throw new Error(msg);
  }
  console.log(`✅ PASS: ${msg}`);
}

function assertNoRawPii(payload, label) {
  const str = JSON.stringify(payload);
  for (const re of RAW_PII_PATTERNS) {
    assert(!re.test(str), `${label} contains ZERO raw PII (checked ${re})`);
  }
}

async function runTests() {
  console.log(`\nRunning EduCRM Security & Gateway Verification against ${BASE}...\n`);

  // 1. Health
  let res = await fetch(`${BASE}/api/health`);
  assert(res.status === 200, 'Health endpoint returns 200');

  // 2. Office Gate — Block Home Wi-Fi IP
  res = await fetch(`${BASE}/api/students`, {
    headers: { ...OFFICE_HEADERS, 'x-simulated-ip': '49.36.82.11' },
  });
  assert(res.status === 403, 'Home Wi-Fi IP (49.36.82.11) blocked with HTTP 403');
  const netDeny = await res.json();
  assert(netDeny.code === 'NETWORK_DENIED', 'Returns NETWORK_DENIED code');

  // 3. Office Gate — Block Unregistered Device
  res = await fetch(`${BASE}/api/students`, {
    headers: { ...OFFICE_HEADERS, 'x-device-id': 'DEV-PERSONAL-99' },
  });
  assert(res.status === 403, 'Unregistered device blocked with HTTP 403');

  // 4. Hard limit cap <= 25 for counsellors; supervisors allowed up to 200 + Zero Raw PII
  res = await fetch(`${BASE}/api/students?limit=500`, { headers: OFFICE_HEADERS });
  assert(res.status === 200, 'Authorized counsellor list returns 200');
  const counsellorListData = await res.json();
  assert(counsellorListData.meta?.limitCapEnforced === 25 && counsellorListData.students.length <= 25, `Counsellor list cap enforced (${counsellorListData.students.length} <= 25)`);
  assertNoRawPii(counsellorListData, 'GET /api/students (counsellor)');

  res = await fetch(`${BASE}/api/students?limit=500`, { headers: DPO_HEADERS });
  assert(res.status === 200, 'Authorized DPO list returns 200');
  const listData = await res.json();
  assert(listData.meta?.limitCapEnforced === 200 && listData.students.length <= 200, `Supervisor list cap allows all leads (${listData.students.length} <= 200)`);
  assertNoRawPii(listData, 'GET /api/students');

  // 5. Profile detail + timeline + Zero Raw PII
  res = await fetch(`${BASE}/api/students/stu_1001`, { headers: OFFICE_HEADERS });
  const detailData = await res.json();
  assert(res.status === 200, 'Student profile returns 200');
  assert(detailData.student.phone_masked.includes('••••••'), 'Phone is masked');
  assert(detailData.student.contact_token.startsWith('tok_stu_'), 'Opaque contact_token issued');
  assertNoRawPii(detailData, 'GET /api/students/stu_1001');

  // 6. Export Trap — Always 403
  res = await fetch(`${BASE}/api/students/export`, { headers: DPO_HEADERS });
  assert(res.status === 403, 'Bulk export blocked with HTTP 403 even for Manager/DPO');
  const expData = await res.json();
  assert(expData.code === 'BLOCKED_EXPORT', 'Returns BLOCKED_EXPORT code');

  // 7. DPDP Minor Guard — Block WhatsApp to unverified under-18 student (stu_1002)
  res = await fetch(`${BASE}/api/gateway/outbound`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({
      student_id: 'stu_1002',
      channel: 'whatsapp',
      body: 'Unauthorized minor outreach test',
    }),
  });
  assert(res.status === 403, 'Under-18 unverified minor outbound blocked with HTTP 403');
  const minorErr = await res.json();
  assert(minorErr.code === 'MINOR_CONSENT_REQUIRED', 'Returns MINOR_CONSENT_REQUIRED code');

  // 8. Omnichannel Gateway — Outbound dispatch succeeds & wipes memory
  res = await fetch(`${BASE}/api/gateway/outbound`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({
      student_id: 'stu_1001',
      channel: 'whatsapp',
      body: 'Verification test: sharing UGC-DEB brochure.',
      template_code: 'WA_UGC_BROCHURE',
    }),
  });
  assert(res.status === 201, 'Omnichannel gateway outbound returns 201');
  const outData = await res.json();
  assert(outData.memoryWipeVerified === true, 'In-memory plaintext Buffer wipe verified');
  assertNoRawPii(outData, 'POST /api/gateway/outbound');

  // 9. Simulator Deduplication via HMAC-SHA256 Blind Index
  res = await fetch(`${BASE}/api/simulator/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Aarav Duplicate Test',
      phone: '9820144321',
      course_interest: 'Online MBA',
      dpdp_consent: true,
    }),
  });
  const dupData = await res.json();
  assert(res.status === 200 && dupData.deduplicated === true, 'Blind-index HMAC deduplication detected duplicate lead');
  assertNoRawPii(dupData, 'POST /api/simulator/enquiry');

  // 9b. Inbound simulator webhook (regression test for ReferenceError fix)
  res = await fetch(`${BASE}/api/simulator/inbound`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      student_id: 'stu_1001',
      channel: 'whatsapp',
      body: 'Inbound WhatsApp verification ping',
    }),
  });
  assert(res.status === 201, 'POST /api/simulator/inbound returns 201 cleanly');

  // 10. Tamper-Evident Audit Chain Integrity Verification
  res = await fetch(`${BASE}/api/audit/verify`, { headers: DPO_HEADERS });
  assert(res.status === 200, 'Audit verify endpoint returns 200');
  const auditCheck = await res.json();
  assert(auditCheck.valid === true, `SHA-256 hash chain VALID across ${auditCheck.totalEntries} entries`);

  // 11. Manager Analytics & Device Revocation
  res = await fetch(`${BASE}/api/analytics/overview`, { headers: DPO_HEADERS });
  assert(res.status === 200, 'Analytics overview returns 200');

  res = await fetch(`${BASE}/api/security/devices/DEV-NOI-01/revoke`, {
    method: 'POST',
    headers: DPO_HEADERS,
  });
  assert(res.status === 200, 'Device revocation succeeds for DPO');

  res = await fetch(`${BASE}/api/students`, {
    headers: { ...OFFICE_HEADERS, 'x-device-id': 'DEV-NOI-01' },
  });
  assert(res.status === 403, 'Revoked device DEV-NOI-01 immediately locked out with HTTP 403');

  // Restore DEV-NOI-01 so demo starts clean
  res = await fetch(`${BASE}/api/security/devices/DEV-NOI-01/restore`, {
    method: 'POST',
    headers: DPO_HEADERS,
  });
  assert(res.status === 200, 'Device restoration succeeds for DPO');

  // 12. Strict Row-Level RBAC — Counsellor Ananya blocked from Vikram's lead stu_1008
  res = await fetch(`${BASE}/api/students/stu_1008`, { headers: OFFICE_HEADERS });
  assert(res.status === 403, 'Counsellor usr_c_ananya blocked from stu_1008 (assigned to Vikram) with HTTP 403');
  const ownErr = await res.json();
  assert(ownErr.code === 'LEAD_OWNERSHIP_DENIED', 'Returns LEAD_OWNERSHIP_DENIED code on profile read');

  res = await fetch(`${BASE}/api/gateway/outbound`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ student_id: 'stu_1008', channel: 'whatsapp', body: 'Cross-counsellor test' }),
  });
  assert(res.status === 403, 'Counsellor usr_c_ananya blocked from messaging stu_1008 via gateway');

  // 13. Locked-down GET /api/simulator/students & SSE stream
  res = await fetch(`${BASE}/api/simulator/students`, {
    headers: { ...OFFICE_HEADERS, 'x-simulated-ip': '49.36.82.11' },
  });
  assert(res.status === 403, 'GET /api/simulator/students blocked from Home Wi-Fi IP with HTTP 403');

  res = await fetch(`${BASE}/api/events/stream?ip=49.36.82.11&deviceId=DEV-GGN-01&role=counsellor&userId=usr_c_ananya`);
  assert(res.status === 403, 'SSE /api/events/stream blocked from Home Wi-Fi IP with HTTP 403');

  // 14. Print Attempt DLP Audit Log
  res = await fetch(`${BASE}/api/security/print-attempt`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ view: 'counsellor' }),
  });
  const printData = await res.json();
  assert(res.status === 201 && printData.action === 'BLOCKED_PRINT', 'POST /api/security/print-attempt logs BLOCKED_PRINT');

  // 15. Live Audit Tamper Simulation & Compliance Score Drop + Restore
  res = await fetch(`${BASE}/api/analytics/overview`, { headers: DPO_HEADERS });
  const beforeAn = await res.json();
  const scoreBefore = beforeAn.kpis.complianceScore;

  res = await fetch(`${BASE}/api/audit/simulate-tamper`, { method: 'POST', headers: DPO_HEADERS });
  assert(res.status === 200, 'POST /api/audit/simulate-tamper succeeds for DPO');

  res = await fetch(`${BASE}/api/audit/verify`, { headers: DPO_HEADERS });
  const tamperedVerify = await res.json();
  assert(tamperedVerify.valid === false, `GET /api/audit/verify detects tamper (valid=false, brokenAtSeq=${tamperedVerify.brokenAtSeq})`);

  res = await fetch(`${BASE}/api/analytics/overview`, { headers: DPO_HEADERS });
  const tamperedAn = await res.json();
  assert(
    tamperedAn.kpis.complianceScore <= scoreBefore - 50,
    `DPDP Compliance Score drops by 50 pts on tamper (${scoreBefore}% -> ${tamperedAn.kpis.complianceScore}%)`
  );

  res = await fetch(`${BASE}/api/audit/restore-tamper`, { method: 'POST', headers: DPO_HEADERS });
  assert(res.status === 200, 'POST /api/audit/restore-tamper succeeds for DPO');

  res = await fetch(`${BASE}/api/audit/verify`, { headers: DPO_HEADERS });
  const restoredVerify = await res.json();
  assert(restoredVerify.valid === true, `GET /api/audit/verify confirms restored chain (valid=true across ${restoredVerify.totalEntries} entries)`);

  // 16. Staff Authentication (Office IP + Device Gate + HMAC session token)
  res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-simulated-ip': '49.36.82.11', 'x-device-id': 'DEV-GGN-01' },
    body: JSON.stringify({ email: 'ananya@educrm.in', password: 'EduCRM@2026' }),
  });
  assert(res.status === 403, 'POST /api/auth/login blocks Home Wi-Fi IP with HTTP 403');

  res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-simulated-ip': '10.24.0.15', 'x-device-id': 'DEV-GGN-01' },
    body: JSON.stringify({ email: 'ananya@educrm.in', password: 'WrongPassword!' }),
  });
  assert(res.status === 401, 'POST /api/auth/login rejects wrong password with HTTP 401');

  res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-simulated-ip': '10.24.0.15', 'x-device-id': 'DEV-GGN-01' },
    body: JSON.stringify({ email: 'ananya@educrm.in', password: 'EduCRM@2026' }),
  });
  const loginData = await res.json();
  assert(res.status === 200 && Boolean(loginData.token) && loginData.user?.role === 'counsellor', 'POST /api/auth/login succeeds and returns HMAC session token');

  res = await fetch(`${BASE}/api/auth/logout`, { method: 'POST', headers: OFFICE_HEADERS });
  assert(res.status === 200, 'POST /api/auth/logout logs session exit cleanly');

  // 17. EduCRM v2 — Zero-PII AI Co-Pilot Insights + RBAC
  res = await fetch(`${BASE}/api/gateway/insights`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ student_id: 'stu_1001' }),
  });
  const insightData = await res.json();
  assert(
    res.status === 200 && typeof insightData.score === 'number' && insightData.piiFree === true && Boolean(insightData.nextBestAction?.label),
    `POST /api/gateway/insights returns zero-PII score (${insightData.score}/100, ${insightData.tier})`
  );
  assertNoRawPii(insightData, 'POST /api/gateway/insights');

  res = await fetch(`${BASE}/api/gateway/insights`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ student_id: 'stu_1008' }),
  });
  assert(res.status === 403, 'POST /api/gateway/insights enforces counsellor RBAC (403 LEAD_OWNERSHIP_DENIED)');

  // 18. EduCRM v2 — Unbundled DPDP Consent Preferences + Withdrawal Guard + Restore
  res = await fetch(`${BASE}/api/students/stu_1001/consent-preferences`, {
    method: 'PATCH',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ fee_emi: false }),
  });
  const prefsData = await res.json();
  assert(
    res.status === 200 && prefsData.student?.consent_preferences?.fee_emi === false && prefsData.student?.consent_preferences?.counselling === true,
    'PATCH /api/students/stu_1001/consent-preferences updates unbundled purpose toggle'
  );

  res = await fetch(`${BASE}/api/students/stu_1001/withdraw-consent`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ reason: 'Verification test withdrawal', request_erasure: true }),
  });
  const withdrawData = await res.json();
  assert(
    res.status === 200 && withdrawData.student?.dpdp_consent_given === false && withdrawData.student?.erasure_requested === true,
    'POST /api/students/stu_1001/withdraw-consent locks consent & flags erasure'
  );

  res = await fetch(`${BASE}/api/gateway/outbound`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
    body: JSON.stringify({ student_id: 'stu_1001', channel: 'whatsapp', body: 'Should be blocked' }),
  });
  const blockedWithdraw = await res.json();
  assert(res.status === 403 && blockedWithdraw.code === 'CONSENT_WITHDRAWN', 'Gateway blocks outbound after consent withdrawal (403 CONSENT_WITHDRAWN)');

  res = await fetch(`${BASE}/api/students/stu_1001/restore-consent`, {
    method: 'POST',
    headers: OFFICE_HEADERS,
  });
  const restoreData = await res.json();
  assert(res.status === 200 && restoreData.student?.dpdp_consent_given === true, 'POST /api/students/stu_1001/restore-consent unlocks fresh opt-in');

  console.log('\n🎉 All EduCRM v2 security invariants, AI insights, DPDP consent, RBAC, auth & tamper checks PASSED!\n');
}

runTests().catch((err) => {
  console.error('\nVerification aborted:', err.message);
  process.exit(1);
});
