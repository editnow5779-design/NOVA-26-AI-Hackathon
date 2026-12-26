import { Router } from 'express';
import { queryAll, queryOne, run } from '../db/index.js';
import { accessGate, evaluateAccess, requireRoles } from '../security/accessGate.js';
import { appendAuditLog } from '../security/audit.js';

const router = Router();

/**
 * Public non-PII security context endpoint so the UI Simulator Bar always knows
 * the allowed demo options and current caller gate verdict without exposing any student data.
 */
router.get('/context', (req, res) => {
  const verdict = evaluateAccess(req);
  const users = queryAll(
    'SELECT id, name, role, branch, languages_json, specializations_json FROM users WHERE is_active = 1 ORDER BY role, name'
  ).map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role,
    branch: u.branch,
    languages: JSON.parse(u.languages_json || '[]'),
    specializations: JSON.parse(u.specializations_json || '[]'),
  }));

  const devices = queryAll('SELECT device_id, label, branch, status FROM office_devices ORDER BY device_id ASC');
  const ips = queryAll('SELECT id, cidr, label, branch, is_active FROM allowed_ips ORDER BY id ASC');

  res.json({
    verdict: {
      allowed: verdict.allowed,
      code: verdict.code,
      reason: verdict.reason || null,
      ip: verdict.ip,
      deviceId: verdict.deviceId,
      role: verdict.role,
      userId: verdict.userId,
    },
    demoUsers: users,
    registeredDevices: devices,
    allowedIps: ips,
  });
});

// List full device registry & IP CIDRs (Team Lead & Manager/DPO)
router.get('/devices', accessGate, requireRoles('manager_dpo', 'team_lead'), (req, res) => {
  const devices = queryAll(
    `SELECT d.*, u.name AS assigned_user_name, u.role AS assigned_user_role
     FROM office_devices d
     LEFT JOIN users u ON u.id = d.assigned_user_id
     ORDER BY d.device_id ASC`
  );
  const ips = queryAll('SELECT * FROM allowed_ips ORDER BY id ASC');
  res.json({ devices, allowedIps: ips });
});

// 1-click revoke office device (Manager/DPO only)
router.post('/devices/:deviceId/revoke', accessGate, requireRoles('manager_dpo'), async (req, res) => {
  const { deviceId } = req.params;
  const device = queryOne('SELECT * FROM office_devices WHERE device_id = ?', [deviceId]);
  if (!device) {
    return res.status(404).json({ error: 'Device not found.' });
  }

  const nowIso = new Date().toISOString();
  run(
    "UPDATE office_devices SET status = 'revoked', revoked_at = ?, revoked_by = ? WHERE device_id = ?",
    [nowIso, req.auth.userId, deviceId]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'DEVICE_REVOKED',
    entityType: 'device',
    entityId: deviceId,
    severity: 'critical',
    metadata: { label: device.label, branch: device.branch },
  });

  res.json({
    ok: true,
    device: queryOne('SELECT * FROM office_devices WHERE device_id = ?', [deviceId]),
  });
});

// Restore revoked office device (Manager/DPO only)
router.post('/devices/:deviceId/restore', accessGate, requireRoles('manager_dpo'), async (req, res) => {
  const { deviceId } = req.params;
  const device = queryOne('SELECT * FROM office_devices WHERE device_id = ?', [deviceId]);
  if (!device) {
    return res.status(404).json({ error: 'Device not found.' });
  }

  run(
    "UPDATE office_devices SET status = 'active', revoked_at = NULL, revoked_by = NULL WHERE device_id = ?",
    [deviceId]
  );

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'DEVICE_RESTORED',
    entityType: 'device',
    entityId: deviceId,
    severity: 'info',
    metadata: { label: device.label, branch: device.branch },
  });

  res.json({
    ok: true,
    device: queryOne('SELECT * FROM office_devices WHERE device_id = ?', [deviceId]),
  });
});

// Toggle allowed IP CIDR active status (Manager/DPO only)
router.post('/ips/:id/toggle', accessGate, requireRoles('manager_dpo'), async (req, res) => {
  const { id } = req.params;
  const row = queryOne('SELECT * FROM allowed_ips WHERE id = ?', [id]);
  if (!row) {
    return res.status(404).json({ error: 'Allowed IP entry not found.' });
  }
  const nextVal = Number(row.is_active) === 1 ? 0 : 1;
  run('UPDATE allowed_ips SET is_active = ? WHERE id = ?', [nextVal, id]);

  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: nextVal ? 'IP_CIDR_ENABLED' : 'IP_CIDR_DISABLED',
    entityType: 'allowed_ip',
    entityId: row.cidr,
    severity: nextVal ? 'info' : 'warning',
    metadata: { label: row.label },
  });

  res.json({
    ok: true,
    allowedIp: queryOne('SELECT * FROM allowed_ips WHERE id = ?', [id]),
  });
});

// Log blocked print attempt (Ctrl+P / window.print deterrence)
router.post('/print-attempt', accessGate, async (req, res) => {
  const entry = await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'BLOCKED_PRINT',
    entityType: 'dlp_guard',
    entityId: String(req.body?.view || 'workspace').slice(0, 64),
    severity: 'warning',
    metadata: {
      reason: 'Printing student records blocked under DPDP Zero Data Leakage Policy.',
    },
  });

  res.status(201).json({
    ok: true,
    auditEventId: entry.id,
    auditSeq: entry.seq,
    action: 'BLOCKED_PRINT',
  });
});

export default router;
