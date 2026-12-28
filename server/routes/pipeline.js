import { Router } from 'express';
import { queryAll, queryOne, run } from '../db/index.js';
import { accessGate, requireRoles } from '../security/accessGate.js';
import { appendAuditLog, verifyAuditChain } from '../security/audit.js';
import { getAllocationRules, selectCounsellor } from '../services/allocator.js';
import { serializeStudent } from './students.js';

const router = Router();

const STAGES = [
  'new_inquiry',
  'counselling_call',
  'ugc_deb_shortlisted',
  'portal_applied_deb_id',
  'enrolled',
];

// Team Lead Kanban Board across 5 pipeline stages + SLA breach alerts
router.get('/pipeline/board', accessGate, requireRoles('team_lead', 'manager_dpo'), (req, res) => {
  const rows = queryAll(
    `SELECT s.*, u.name AS counsellor_name,
            (SELECT COUNT(*) FROM channel_events ce WHERE ce.student_id = s.id) AS event_count
     FROM students s
     LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     ORDER BY COALESCE(s.last_contacted_at, s.created_at) DESC, s.sla_due_at ASC`
  );

  const columns = {};
  for (const st of STAGES) {
    columns[st] = [];
  }

  const nowMs = Date.now();
  const slaBreaches = [];

  for (const row of rows) {
    const serialized = serializeStudent(row, { includeExtras: true });
    if (columns[serialized.stage]) {
      columns[serialized.stage].push(serialized);
    }
    if (serialized.stage !== 'enrolled' && new Date(serialized.sla_due_at).getTime() < nowMs) {
      slaBreaches.push(serialized);
    }
  }

  res.json({ columns, slaBreaches, totalLeads: rows.length });
});

// Get auto-allocation rules
router.get('/allocation/rules', accessGate, requireRoles('team_lead', 'manager_dpo'), (req, res) => {
  const rules = getAllocationRules();
  const counsellors = queryAll(
    `SELECT u.id, u.name, u.branch, u.languages_json, u.specializations_json,
            (SELECT COUNT(*) FROM students s WHERE s.assigned_counsellor_id = u.id) AS total_assigned,
            (SELECT COUNT(*) FROM students s WHERE s.assigned_counsellor_id = u.id AND s.stage != 'enrolled') AS open_leads
     FROM users u
     WHERE u.role = 'counsellor' AND u.is_active = 1
     ORDER BY u.id ASC`
  ).map((c) => ({
    id: c.id,
    name: c.name,
    branch: c.branch,
    languages: JSON.parse(c.languages_json || '[]'),
    specializations: JSON.parse(c.specializations_json || '[]'),
    total_assigned: Number(c.total_assigned || 0),
    open_leads: Number(c.open_leads || 0),
  }));

  res.json({
    rules: {
      round_robin_enabled: Boolean(rules.round_robin_enabled),
      language_match_enabled: Boolean(rules.language_match_enabled),
      course_specialization_enabled: Boolean(rules.course_specialization_enabled),
      round_robin_cursor: Number(rules.round_robin_cursor || 0),
      updated_by: rules.updated_by,
      updated_at: rules.updated_at,
    },
    counsellors,
  });
});

// Update auto-allocation rules
router.put('/allocation/rules', accessGate, requireRoles('team_lead', 'manager_dpo'), async (req, res) => {
  const {
    round_robin_enabled = true,
    language_match_enabled = true,
    course_specialization_enabled = true,
  } = req.body || {};
  const nowIso = new Date().toISOString();

  run(
    `UPDATE allocation_rules
     SET round_robin_enabled = ?, language_match_enabled = ?, course_specialization_enabled = ?, updated_by = ?, updated_at = ?
     WHERE id = 'default'`,
    [
      round_robin_enabled ? 1 : 0,
      language_match_enabled ? 1 : 0,
      course_specialization_enabled ? 1 : 0,
      req.auth.userId,
      nowIso,
    ]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'RULES_UPDATED',
    entityType: 'allocation_rules',
    entityId: 'default',
    severity: 'info',
    metadata: { round_robin_enabled, language_match_enabled, course_specialization_enabled },
  });

  res.json({
    ok: true,
    rules: getAllocationRules(),
  });
});

// Dry-run auto-allocation rule tester
router.post('/allocation/test', accessGate, requireRoles('team_lead', 'manager_dpo'), (req, res) => {
  const { course_interest = 'Online MBA', language = 'EN' } = req.body || {};
  const result = selectCounsellor({ courseInterest: course_interest, language, dryRun: true });
  res.json(result);
});

// Analytics Overview for Team Lead & Manager/DPO
router.get('/analytics/overview', accessGate, requireRoles('team_lead', 'manager_dpo'), (req, res) => {
  const totalLeads = Number(queryOne('SELECT COUNT(*) AS c FROM students')?.c || 0);
  const activeLeads = Number(queryOne("SELECT COUNT(*) AS c FROM students WHERE stage != 'enrolled'")?.c || 0);
  const enrolledLeads = Number(queryOne("SELECT COUNT(*) AS c FROM students WHERE stage = 'enrolled'")?.c || 0);
  const minorsPending = Number(
    queryOne("SELECT COUNT(*) AS c FROM students WHERE is_minor = 1 AND parental_consent_status != 'verified'")?.c || 0
  );
  const totalMinors = Number(queryOne('SELECT COUNT(*) AS c FROM students WHERE is_minor = 1')?.c || 0);
  const consentGiven = Number(queryOne('SELECT COUNT(*) AS c FROM students WHERE dpdp_consent_given = 1')?.c || 0);
  const blockedExports = Number(queryOne("SELECT COUNT(*) AS c FROM audit_logs WHERE action = 'BLOCKED_EXPORT'")?.c || 0);
  const unauthorizedAttempts = Number(
    queryOne("SELECT COUNT(*) AS c FROM audit_logs WHERE action = 'UNAUTHORIZED_ACCESS'")?.c || 0
  );
  const minorBlocks = Number(
    queryOne("SELECT COUNT(*) AS c FROM audit_logs WHERE action = 'MINOR_OUTREACH_BLOCKED'")?.c || 0
  );
  const activeDevices = Number(queryOne("SELECT COUNT(*) AS c FROM office_devices WHERE status = 'active'")?.c || 0);
  const totalDevices = Number(queryOne('SELECT COUNT(*) AS c FROM office_devices')?.c || 0);
  const slaBreaches = Number(
    queryOne("SELECT COUNT(*) AS c FROM students WHERE stage != 'enrolled' AND sla_due_at < ?", [
      new Date().toISOString(),
    ])?.c || 0
  );

  // Funnel counts (cumulative progression representation)
  const stageLabels = {
    new_inquiry: 'New Inquiry',
    counselling_call: 'Counselling Call',
    ugc_deb_shortlisted: 'UGC-DEB Shortlisted',
    portal_applied_deb_id: 'Portal / DEB-ID',
    enrolled: 'Enrolled',
  };
  const funnel = STAGES.map((st) => ({
    stage: st,
    label: stageLabels[st],
    count: Number(queryOne('SELECT COUNT(*) AS c FROM students WHERE stage = ?', [st])?.c || 0),
  }));

  // Counsellor performance
  const counsellorPerf = queryAll(
    `SELECT u.id, u.name,
            (SELECT COUNT(*) FROM students s WHERE s.assigned_counsellor_id = u.id) AS assigned,
            (SELECT COUNT(*) FROM students s WHERE s.assigned_counsellor_id = u.id AND s.stage IN ('ugc_deb_shortlisted','portal_applied_deb_id','enrolled')) AS progressed,
            (SELECT COUNT(*) FROM students s WHERE s.assigned_counsellor_id = u.id AND s.stage = 'enrolled') AS enrolled,
            (SELECT COUNT(*) FROM channel_events ce WHERE ce.actor_id = u.id AND ce.direction IN ('outbound','in_person')) AS touchpoints
     FROM users u
     WHERE u.role = 'counsellor'
     ORDER BY u.name ASC`
  ).map((r) => ({
    id: r.id,
    name: r.name,
    shortName: r.name.split(' ')[0],
    assigned: Number(r.assigned || 0),
    progressed: Number(r.progressed || 0),
    enrolled: Number(r.enrolled || 0),
    touchpoints: Number(r.touchpoints || 0),
  }));

  // Channel distribution across all 7 channels
  const channels = ['call', 'whatsapp', 'sms', 'email', 'web_chat', 'video', 'walk_in'];
  const channelVolume = channels.map((ch) => ({
    channel: ch,
    count: Number(queryOne('SELECT COUNT(*) AS c FROM channel_events WHERE channel = ?', [ch])?.c || 0),
  }));

  // Compute dynamic DPDP Compliance Score:
  //   (a) DPDP consent coverage (40 pts)
  //   (b) Audit chain cryptographic integrity (50 pts — immediately drops 50 pts if tampered!)
  //   (c) Active device registry posture (10 pts)
  const chainCheck = verifyAuditChain();
  const consentPct = totalLeads > 0 ? consentGiven / totalLeads : 1;
  const deviceHygienePct = totalDevices > 0 ? activeDevices / totalDevices : 1;
  const baseScore = Math.round(consentPct * 40 + (chainCheck.valid ? 50 : 0) + deviceHygienePct * 10);
  const complianceScore = Math.max(0, Math.min(100, baseScore));

  res.json({
    kpis: {
      totalLeads,
      activeLeads,
      enrolledLeads,
      conversionRate: totalLeads > 0 ? Math.round((enrolledLeads / totalLeads) * 1000) / 10 : 0,
      complianceScore,
      auditChainValid: chainCheck.valid,
      auditBrokenAtSeq: chainCheck.brokenAtSeq,
      blockedExports,
      unauthorizedAttempts,
      minorBlocks,
      minorsPending,
      totalMinors,
      activeDevices,
      totalDevices,
      slaBreaches,
      totalAuditEntries: Number(queryOne('SELECT COUNT(*) AS c FROM audit_logs')?.c || 0),
    },
    funnel,
    counsellorPerf,
    channelVolume,
  });
});

export default router;
