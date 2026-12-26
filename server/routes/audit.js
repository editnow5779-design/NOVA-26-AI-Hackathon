import { Router } from 'express';
import { queryAll, queryOne, run } from '../db/index.js';
import { accessGate, requireRoles } from '../security/accessGate.js';
import { verifyAuditChain, appendAuditLog } from '../security/audit.js';
import { broadcastEvent } from '../services/events.js';

const router = Router();

// In-memory snapshot strictly for the Manager/DPO live tamper-detection demo toggle
let tamperBackup = null;

// List tamper-evident audit logs (Manager/DPO & Team Lead)
router.get('/logs', accessGate, requireRoles('manager_dpo', 'team_lead'), (req, res) => {
  const action = String(req.query.action || '').trim();
  const severity = String(req.query.severity || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rawLimit = Number(req.query.limit || 60);
  const limit = Math.min(Math.max(Number.isNaN(rawLimit) ? 60 : rawLimit, 1), 150);

  const where = [];
  const params = [];

  if (action && action !== 'all') {
    where.push('a.action = ?');
    params.push(action);
  }
  if (severity && severity !== 'all') {
    where.push('a.severity = ?');
    params.push(severity);
  }
  if (q) {
    where.push(
      '(LOWER(a.action) LIKE ? OR LOWER(a.entity_id) LIKE ? OR LOWER(a.actor_id) LIKE ? OR LOWER(a.device_id) LIKE ? OR LOWER(a.ip_address) LIKE ? OR LOWER(a.metadata_json) LIKE ?)'
    );
    const pat = `%${q}%`;
    params.push(pat, pat, pat, pat, pat, pat);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = queryAll(
    `SELECT a.*, u.name AS actor_name
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_id
     ${whereSql}
     ORDER BY a.seq DESC
     LIMIT ?`,
    [...params, limit]
  );

  const totalRow = queryOne('SELECT COUNT(*) AS total FROM audit_logs');

  res.json({
    logs: rows.map((r) => {
      let metadata = {};
      try {
        metadata = JSON.parse(r.metadata_json || '{}');
      } catch {
        metadata = {};
      }
      return {
        seq: Number(r.seq),
        id: r.id,
        prev_hash: r.prev_hash,
        entry_hash: r.entry_hash,
        actor_id: r.actor_id,
        actor_name: r.actor_name || r.actor_id,
        actor_role: r.actor_role,
        device_id: r.device_id,
        ip_address: r.ip_address,
        action: r.action,
        entity_type: r.entity_type,
        entity_id: r.entity_id,
        severity: r.severity,
        metadata,
        created_at: r.created_at,
      };
    }),
    total: Number(totalRow?.total || 0),
    tamperActive: Boolean(tamperBackup),
    tamperedSeq: tamperBackup?.seq || null,
  });
});

// Cryptographic SHA-256 chain integrity verification
router.get('/verify', accessGate, requireRoles('manager_dpo', 'team_lead'), async (req, res) => {
  const result = verifyAuditChain();

  // Only append AUDIT_VERIFIED when the chain isn't currently under demo tamper, so restoring yields a 100% clean chain.
  if (!tamperBackup) {
    await appendAuditLog({
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      deviceId: req.auth.deviceId,
      ipAddress: req.auth.ip,
      action: 'AUDIT_VERIFIED',
      entityType: 'audit_chain',
      entityId: `seq_1_to_${result.totalEntries}`,
      severity: result.valid ? 'info' : 'critical',
      metadata: {
        valid: result.valid,
        totalEntries: result.totalEntries,
        brokenAtSeq: result.brokenAtSeq,
        headHashPrefix: result.headHash.slice(0, 16),
      },
    });
  }

  res.json({
    ...result,
    tamperActive: Boolean(tamperBackup),
    tamperedSeq: tamperBackup?.seq || null,
  });
});

// Manager / DPO Demo Control: simulate a malicious direct-SQLite row mutation
router.post('/simulate-tamper', accessGate, requireRoles('manager_dpo'), (req, res) => {
  if (tamperBackup) {
    return res.json({
      ok: true,
      alreadyTampered: true,
      tamperedSeq: tamperBackup.seq,
      verify: verifyAuditChain(),
    });
  }

  const target = queryOne('SELECT seq, id, metadata_json FROM audit_logs WHERE seq = 3')
    || queryOne('SELECT seq, id, metadata_json FROM audit_logs ORDER BY seq ASC LIMIT 1');

  if (!target) {
    return res.status(404).json({ error: 'No audit log entries available to tamper.' });
  }

  tamperBackup = {
    seq: Number(target.seq),
    id: target.id,
    originalMetadataJson: target.metadata_json,
  };

  let mutatedObj = {};
  try {
    mutatedObj = JSON.parse(target.metadata_json || '{}');
  } catch {
    mutatedObj = {};
  }
  mutatedObj._tampered_demo = 'ALTERED_DIRECTLY_IN_SQLITE';

  run('UPDATE audit_logs SET metadata_json = ? WHERE id = ?', [JSON.stringify(mutatedObj), target.id]);

  const verify = verifyAuditChain();

  broadcastEvent(
    'security_alert',
    {
      action: 'AUDIT_TAMPER_SIMULATED',
      severity: 'critical',
      entity_id: `seq_${target.seq}`,
      created_at: new Date().toISOString(),
    },
    (auth) => auth.role === 'manager_dpo' || auth.role === 'team_lead'
  );

  res.json({
    ok: true,
    tamperActive: true,
    tamperedSeq: Number(target.seq),
    verify,
  });
});

// Manager / DPO Demo Control: restore original mutated row cleanly
router.post('/restore-tamper', accessGate, requireRoles('manager_dpo'), (req, res) => {
  if (tamperBackup) {
    run('UPDATE audit_logs SET metadata_json = ? WHERE id = ?', [
      tamperBackup.originalMetadataJson,
      tamperBackup.id,
    ]);
    const restoredSeq = tamperBackup.seq;
    tamperBackup = null;
    const verify = verifyAuditChain();
    return res.json({
      ok: true,
      tamperActive: false,
      restoredSeq,
      verify,
    });
  }

  res.json({
    ok: true,
    tamperActive: false,
    restoredSeq: null,
    verify: verifyAuditChain(),
  });
});

export default router;
