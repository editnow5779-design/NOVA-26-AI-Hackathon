import { Router } from 'express';
import { queryAll, queryOne, run } from '../db/index.js';
import { accessGate } from '../security/accessGate.js';
import { appendAuditLog } from '../security/audit.js';
import { encryptPii, maskPhone } from '../security/crypto.js';

const router = Router();

const VALID_STAGES = [
  'new_inquiry',
  'counselling_call',
  'ugc_deb_shortlisted',
  'portal_applied_deb_id',
  'enrolled',
];

const MINOR_BLOCKED_STAGES = new Set(['portal_applied_deb_id', 'enrolled']);

// Server-side 30s deduplication window for PROFILE_VIEW logs (never trust client query params)
const PROFILE_VIEW_DEDUP_MS = 30 * 1000;
const recentProfileViews = new Map();

function shouldLogProfileView(actorId, deviceId, studentId) {
  const now = Date.now();
  const key = `${actorId}:${deviceId}:${studentId}`;
  const last = recentProfileViews.get(key);
  if (last && now - last < PROFILE_VIEW_DEDUP_MS) {
    return false;
  }
  recentProfileViews.set(key, now);
  // Softly prune old keys if map grows
  if (recentProfileViews.size > 500) {
    for (const [k, ts] of recentProfileViews.entries()) {
      if (now - ts >= PROFILE_VIEW_DEDUP_MS) recentProfileViews.delete(k);
    }
  }
  return true;
}

/**
 * Strict row-level RBAC enforcement for counsellors:
 * Counsellors may only read/mutate leads explicitly assigned to them.
 */
async function enforceLeadOwnership(req, res, student) {
  if (req.auth.role === 'counsellor' && student.assigned_counsellor_id !== req.auth.userId) {
    await appendAuditLog({
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      deviceId: req.auth.deviceId,
      ipAddress: req.auth.ip,
      action: 'UNAUTHORIZED_ACCESS',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'critical',
      metadata: {
        code: 'LEAD_OWNERSHIP_DENIED',
        assigned_counsellor_id: student.assigned_counsellor_id,
        attempted_by: req.auth.userId,
        method: req.method,
        path: req.originalUrl,
      },
    });
    res.status(403).json({
      error: 'Access denied: counsellors may only view or update leads assigned to them.',
      code: 'LEAD_OWNERSHIP_DENIED',
    });
    return false;
  }
  return true;
}

/**
 * STRICT Zero-Raw-PII Serializer.
 * Never includes phone_encrypted, email_encrypted, phone_blind_hash, email_blind_hash, or guardian_phone_encrypted.
 */
export function serializeStudent(row, { includeExtras = false } = {}) {
  const rawChecklist = (() => {
    try {
      return JSON.parse(row.doc_checklist_json || '{}');
    } catch {
      return {};
    }
  })();

  const { _consent_prefs, _consent_meta, ...checklist } = rawChecklist;
  const consentPreferences = {
    counselling: _consent_prefs?.counselling !== false,
    fee_emi: _consent_prefs?.fee_emi !== false,
    program_updates: _consent_prefs?.program_updates !== false,
  };

  const base = {
    id: row.id,
    contact_token: row.contact_token,
    full_name: row.full_name,
    phone_masked: row.phone_masked,
    email_masked: row.email_masked,
    age: Number(row.age),
    is_minor: Number(row.is_minor) === 1,
    dpdp_consent_given: Number(row.dpdp_consent_given) === 1,
    dpdp_consent_at: row.dpdp_consent_at,
    dpdp_consent_source: row.dpdp_consent_source,
    consent_preferences: consentPreferences,
    consent_withdrawn_at: _consent_meta?.withdrawn_at || null,
    consent_withdrawn_reason: _consent_meta?.reason || null,
    erasure_requested: Boolean(_consent_meta?.erasure_requested),
    parental_consent_status: row.parental_consent_status,
    guardian_name: row.guardian_name || null,
    guardian_relation: row.guardian_relation || null,
    guardian_phone_masked: row.guardian_phone_masked || null,
    guardian_consent_method: row.guardian_consent_method || null,
    guardian_verified_at: row.guardian_verified_at || null,
    course_interest: row.course_interest,
    program_level: row.program_level,
    language: row.language,
    source: row.source,
    city: row.city,
    state: row.state,
    stage: row.stage,
    assigned_counsellor_id: row.assigned_counsellor_id,
    assigned_counsellor_name: row.counsellor_name || null,
    priority_score: Number(row.priority_score || 50),
    sla_due_at: row.sla_due_at,
    unread_count: Number(row.unread_count || 0),
    ugc_deb_verified: Number(row.ugc_deb_verified) === 1,
    deb_id_number: row.deb_id_number || null,
    doc_checklist: checklist,
    last_contacted_at: row.last_contacted_at,
    last_activity_at: row.last_contacted_at || row.updated_at || row.created_at,
    stage_updated_at: row.updated_at || row.created_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };

  if (includeExtras) {
    base.event_count = Number(row.event_count || 0);
  }
  return base;
}

function serializeEvent(row) {
  let metadata = {};
  try {
    metadata = JSON.parse(row.metadata_json || '{}');
  } catch {
    metadata = {};
  }
  return {
    id: row.id,
    student_id: row.student_id,
    channel: row.channel,
    direction: row.direction,
    sender_type: row.sender_type,
    actor_id: row.actor_id,
    actor_name: row.actor_name || null,
    subject: row.subject,
    body: row.body,
    template_code: row.template_code,
    status: row.status,
    metadata,
    created_at: row.created_at,
  };
}

// TRAP ANTI-EXFILTRATION ROUTE — Always 403 for all roles! Must be defined before /:id
router.all('/export', accessGate, async (req, res) => {
  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'BLOCKED_EXPORT',
    entityType: 'exfiltration_guard',
    entityId: req.originalUrl,
    severity: 'critical',
    metadata: {
      method: req.method,
      format_requested: req.query.format || req.body?.format || 'csv',
      reason: 'Zero Data Exfiltration Policy: bulk exports are disabled for all roles.',
    },
  });

  res.status(403).json({
    error: 'BLOCKED — Bulk Export Prohibited by DPDP Zero Data Leakage Policy',
    code: 'BLOCKED_EXPORT',
    message: 'This attempt has been logged as a critical security alert for the Manager / DPO.',
  });
});

// List students (Strict <=25 cap for counsellors; up to 200 for supervisors)
router.get('/', accessGate, (req, res) => {
  const isSupervisor = req.auth.role === 'team_lead' || req.auth.role === 'manager_dpo';
  const maxCap = isSupervisor ? 200 : 25;
  const rawLimit = Number(req.query.limit || maxCap);
  const limit = Math.min(Math.max(Number.isNaN(rawLimit) ? maxCap : rawLimit, 1), maxCap);
  const search = String(req.query.q || '').trim().toLowerCase();
  const stage = String(req.query.stage || '').trim();
  const language = String(req.query.language || '').trim();
  const minorOnly = req.query.minor === 'true';

  const where = [];
  const params = [];

  // Strict row-level RBAC: counsellors may ONLY list their own assigned leads (no scope bypass)
  if (req.auth.role === 'counsellor') {
    where.push('s.assigned_counsellor_id = ?');
    params.push(req.auth.userId);
  }

  if (stage && VALID_STAGES.includes(stage)) {
    where.push('s.stage = ?');
    params.push(stage);
  }

  if (language === 'EN' || language === 'HI') {
    where.push('s.language = ?');
    params.push(language);
  }

  if (minorOnly) {
    where.push('s.is_minor = 1');
  }

  if (search) {
    where.push(
      '(LOWER(s.full_name) LIKE ? OR LOWER(s.course_interest) LIKE ? OR LOWER(s.contact_token) LIKE ? OR LOWER(s.city) LIKE ? OR LOWER(s.source) LIKE ?)'
    );
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = queryAll(
    `SELECT s.*, u.name AS counsellor_name,
            (SELECT COUNT(*) FROM channel_events ce WHERE ce.student_id = s.id) AS event_count
     FROM students s
     LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     ${whereSql}
     ORDER BY
       COALESCE(s.last_contacted_at, s.created_at) DESC,
       s.created_at DESC
     LIMIT ?`,
    [...params, limit]
  );

  const countRow = queryOne(`SELECT COUNT(*) AS total FROM students s ${whereSql}`, params);

  res.json({
    students: rows.map((r) => serializeStudent(r, { includeExtras: true })),
    meta: {
      total: Number(countRow?.total || 0),
      returned: rows.length,
      limitCapEnforced: maxCap,
      requestedLimit: rawLimit,
      sort: 'last_activity_desc',
    },
  });
});

// Single student profile + unified 7-channel chronological timeline (logs PROFILE_VIEW)
router.get('/:id', accessGate, async (req, res) => {
  const { id } = req.params;
  const student = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s
     LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ? OR s.contact_token = ?`,
    [id, id]
  );

  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  if (!(await enforceLeadOwnership(req, res, student))) return;

  const channelFilter = String(req.query.channel || '').trim();

  const events = channelFilter && channelFilter !== 'all'
    ? queryAll(
        `SELECT ce.*, u.name AS actor_name
         FROM channel_events ce
         LEFT JOIN users u ON u.id = ce.actor_id
         WHERE ce.student_id = ? AND ce.channel = ?
         ORDER BY ce.created_at ASC`,
        [student.id, channelFilter]
      )
    : queryAll(
        `SELECT ce.*, u.name AS actor_name
         FROM channel_events ce
         LEFT JOIN users u ON u.id = ce.actor_id
         WHERE ce.student_id = ?
         ORDER BY ce.created_at ASC`,
        [student.id]
      );

  if (shouldLogProfileView(req.auth.userId, req.auth.deviceId, student.id)) {
    await appendAuditLog({
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      deviceId: req.auth.deviceId,
      ipAddress: req.auth.ip,
      action: 'PROFILE_VIEW',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'info',
      metadata: {
        course: student.course_interest,
        stage: student.stage,
        is_minor: Number(student.is_minor) === 1,
        masked_contact_only: true,
      },
    });
  }

  res.json({
    student: serializeStudent(student),
    timeline: events.map(serializeEvent),
  });
});

// Update pipeline stage (blocks under-18 unverified minor from portal application / enrollment)
router.patch('/:id/stage', accessGate, async (req, res) => {
  const { id } = req.params;
  const { stage } = req.body || {};

  if (!VALID_STAGES.includes(stage)) {
    return res.status(400).json({ error: `Invalid stage: ${stage}` });
  }

  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  if (!(await enforceLeadOwnership(req, res, student))) return;

  if (
    Number(student.is_minor) === 1 &&
    student.parental_consent_status !== 'verified' &&
    MINOR_BLOCKED_STAGES.has(stage)
  ) {
    await appendAuditLog({
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      deviceId: req.auth.deviceId,
      ipAddress: req.auth.ip,
      action: 'MINOR_OUTREACH_BLOCKED',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'warning',
      metadata: {
        attempted_stage: stage,
        reason: 'Verifiable Parental Consent required before university portal application or enrollment.',
      },
    });
    return res.status(403).json({
      error: `DPDP Minor Guard: Verify parental consent before moving ${student.full_name} to this stage.`,
      code: 'MINOR_CONSENT_REQUIRED',
    });
  }

  const prevStage = student.stage;
  const nowIso = new Date().toISOString();
  run('UPDATE students SET stage = ?, updated_at = ? WHERE id = ?', [stage, nowIso, student.id]);

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'STAGE_CHANGED',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'info',
    metadata: { from: prevStage, to: stage, course: student.course_interest },
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s
     LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ student: serializeStudent(updated) });
});

// Update UGC-DEB verification, DEB-ID & document checklist
router.patch('/:id/checklist', accessGate, async (req, res) => {
  const { id } = req.params;
  const { doc_checklist, ugc_deb_verified, deb_id_number } = req.body || {};

  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  if (!(await enforceLeadOwnership(req, res, student))) return;

  const currentChecklist = (() => {
    try { return JSON.parse(student.doc_checklist_json || '{}'); } catch { return {}; }
  })();
  const nextChecklist = doc_checklist ? { ...currentChecklist, ...doc_checklist } : currentChecklist;
  // Preserve internal unbundled DPDP metadata keys
  if (currentChecklist._consent_prefs) nextChecklist._consent_prefs = currentChecklist._consent_prefs;
  if (currentChecklist._consent_meta) nextChecklist._consent_meta = currentChecklist._consent_meta;
  const nextUgc = ugc_deb_verified !== undefined ? (ugc_deb_verified ? 1 : 0) : student.ugc_deb_verified;
  const nextDebId = deb_id_number !== undefined ? String(deb_id_number).trim().slice(0, 24) : student.deb_id_number;
  const nowIso = new Date().toISOString();

  run(
    'UPDATE students SET doc_checklist_json = ?, ugc_deb_verified = ?, deb_id_number = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(nextChecklist), nextUgc, nextDebId || null, nowIso, student.id]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'CHECKLIST_UPDATED',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'info',
    metadata: { ugc_deb_verified: Boolean(nextUgc), has_deb_id: Boolean(nextDebId) },
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ student: serializeStudent(updated) });
});

// Verify Parental Consent (DPDP Section 9 unlock for under-18 applicants)
router.post('/:id/parental-consent', accessGate, async (req, res) => {
  const { id } = req.params;
  const {
    guardian_name,
    guardian_relation = 'Father',
    guardian_phone,
    consent_method = 'OTP + DigiLocker Mock',
  } = req.body || {};

  if (!guardian_name || !String(guardian_name).trim()) {
    return res.status(400).json({ error: 'Guardian full name is required.' });
  }
  if (!guardian_phone || String(guardian_phone).replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'Valid 10-digit guardian mobile number is required.' });
  }

  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  if (!(await enforceLeadOwnership(req, res, student))) return;

  const nowIso = new Date().toISOString();
  const encryptedGuardianPhone = encryptPii(guardian_phone);
  const maskedGuardianPhone = maskPhone(guardian_phone);

  run(
    `UPDATE students
     SET parental_consent_status = 'verified',
         guardian_name = ?,
         guardian_relation = ?,
         guardian_phone_encrypted = ?,
         guardian_phone_masked = ?,
         guardian_consent_method = ?,
         guardian_verified_at = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      String(guardian_name).trim(),
      String(guardian_relation).trim(),
      encryptedGuardianPhone,
      maskedGuardianPhone,
      String(consent_method).trim(),
      nowIso,
      nowIso,
      student.id,
    ]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'CONSENT_VERIFIED',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'info',
    metadata: {
      guardian_relation,
      consent_method,
      guardian_phone_masked: maskedGuardianPhone,
      minor_age: student.age,
    },
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ ok: true, student: serializeStudent(updated) });
});

// Unbundled DPDP Consent Preferences (Purpose-Specific Opt-In Toggles)
router.patch('/:id/consent-preferences', accessGate, async (req, res) => {
  const { id } = req.params;
  const { counselling, fee_emi, program_updates } = req.body || {};

  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  if (!(await enforceLeadOwnership(req, res, student))) return;

  const raw = (() => {
    try { return JSON.parse(student.doc_checklist_json || '{}'); } catch { return {}; }
  })();

  const prev = raw._consent_prefs || { counselling: true, fee_emi: true, program_updates: true };
  const nextPrefs = {
    counselling: counselling !== undefined ? Boolean(counselling) : prev.counselling,
    fee_emi: fee_emi !== undefined ? Boolean(fee_emi) : prev.fee_emi,
    program_updates: program_updates !== undefined ? Boolean(program_updates) : prev.program_updates,
  };
  raw._consent_prefs = nextPrefs;

  const nowIso = new Date().toISOString();
  run('UPDATE students SET doc_checklist_json = ?, updated_at = ? WHERE id = ?', [
    JSON.stringify(raw),
    nowIso,
    student.id,
  ]);

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'CONSENT_PREFS_UPDATED',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'info',
    metadata: nextPrefs,
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ ok: true, student: serializeStudent(updated) });
});

// DPDP Act Sec 6(4) Consent Withdrawal & Right to Erasure Request
router.post('/:id/withdraw-consent', accessGate, async (req, res) => {
  const { id } = req.params;
  const { reason = 'Student Request', request_erasure = false } = req.body || {};

  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  if (!(await enforceLeadOwnership(req, res, student))) return;

  const raw = (() => {
    try { return JSON.parse(student.doc_checklist_json || '{}'); } catch { return {}; }
  })();
  const nowIso = new Date().toISOString();
  raw._consent_prefs = { counselling: false, fee_emi: false, program_updates: false };
  raw._consent_meta = {
    withdrawn_at: nowIso,
    reason: String(reason).slice(0, 120),
    erasure_requested: Boolean(request_erasure),
  };

  run(
    'UPDATE students SET dpdp_consent_given = 0, doc_checklist_json = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(raw), nowIso, student.id]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'CONSENT_WITHDRAWN',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'warning',
    metadata: {
      reason: raw._consent_meta.reason,
      erasure_requested: Boolean(request_erasure),
      outbound_locked: true,
    },
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ ok: true, student: serializeStudent(updated) });
});

// Restore DPDP Consent after fresh opt-in (for live demo recovery & re-consent workflows)
router.post('/:id/restore-consent', accessGate, async (req, res) => {
  const { id } = req.params;
  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [id, id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  if (!(await enforceLeadOwnership(req, res, student))) return;

  const raw = (() => {
    try { return JSON.parse(student.doc_checklist_json || '{}'); } catch { return {}; }
  })();
  const nowIso = new Date().toISOString();
  raw._consent_prefs = { counselling: true, fee_emi: true, program_updates: true };
  delete raw._consent_meta;

  run(
    'UPDATE students SET dpdp_consent_given = 1, dpdp_consent_at = ?, doc_checklist_json = ?, updated_at = ? WHERE id = ?',
    [nowIso, JSON.stringify(raw), nowIso, student.id]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'CONSENT_RESTORED',
    entityType: 'student',
    entityId: student.contact_token,
    severity: 'info',
    metadata: { source: 'Fresh Opt-in Confirmed' },
  });

  const updated = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.id = ?`,
    [student.id]
  );

  res.json({ ok: true, student: serializeStudent(updated) });
});

export default router;
