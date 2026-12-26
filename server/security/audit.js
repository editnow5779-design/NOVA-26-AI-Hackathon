import crypto from 'node:crypto';
import { queryOne, queryAll, run, withWriteLock } from '../db/index.js';
import { sha256Hex, scrubRawPiiFromText } from './crypto.js';
import { broadcastEvent } from '../services/events.js';

function canonicalPayload(row) {
  return [
    row.seq,
    row.prev_hash,
    row.created_at,
    row.actor_id || '',
    row.actor_role || '',
    row.device_id || '',
    row.ip_address || '',
    row.action,
    row.entity_type || '',
    row.entity_id || '',
    row.severity || 'info',
    row.metadata_json || '{}',
  ].join('|');
}

export function computeEntryHash(row) {
  return sha256Hex(canonicalPayload(row));
}

function sanitizeMetadata(metadata = {}) {
  const safeStr = scrubRawPiiFromText(JSON.stringify(metadata || {}));
  try {
    return JSON.stringify(JSON.parse(safeStr));
  } catch {
    return '{}';
  }
}

/**
 * Append a tamper-evident audit entry chained to the previous row's SHA-256 hash.
 * Serialized through withWriteLock to guarantee strict linear chain order.
 */
export function appendAuditLog({
  actorId = 'anonymous',
  actorRole = 'external',
  deviceId = 'UNKNOWN',
  ipAddress = '0.0.0.0',
  action,
  entityType = 'system',
  entityId = '',
  severity = 'info',
  metadata = {},
  createdAt = null,
}) {
  return withWriteLock(() => {
    const last = queryOne('SELECT seq, entry_hash FROM audit_logs ORDER BY seq DESC LIMIT 1');
    const seq = last ? Number(last.seq) + 1 : 1;
    const prevHash = last ? last.entry_hash : 'GENESIS';
    const timestamp = createdAt || new Date().toISOString();
    const id = `aud_${crypto.randomUUID().slice(0, 12)}`;
    const metadataJson = sanitizeMetadata(metadata);

    const row = {
      seq,
      id,
      prev_hash: prevHash,
      actor_id: String(actorId || 'anonymous'),
      actor_role: String(actorRole || 'external'),
      device_id: String(deviceId || 'UNKNOWN'),
      ip_address: String(ipAddress || '0.0.0.0'),
      action: String(action),
      entity_type: String(entityType || 'system'),
      entity_id: String(entityId || ''),
      severity: ['info', 'warning', 'critical'].includes(severity) ? severity : 'info',
      metadata_json: metadataJson,
      created_at: timestamp,
    };

    const entryHash = computeEntryHash(row);

    run(
      `INSERT INTO audit_logs
       (seq, id, prev_hash, entry_hash, actor_id, actor_role, device_id, ip_address, action, entity_type, entity_id, severity, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.seq,
        row.id,
        row.prev_hash,
        entryHash,
        row.actor_id,
        row.actor_role,
        row.device_id,
        row.ip_address,
        row.action,
        row.entity_type,
        row.entity_id,
        row.severity,
        row.metadata_json,
        row.created_at,
      ]
    );

    const created = { ...row, entry_hash: entryHash };

    // Push real-time security alerts to Manager / DPO & Team Lead SSE listeners
    if (created.severity === 'critical' || created.severity === 'warning') {
      broadcastEvent(
        'security_alert',
        {
          id: created.id,
          seq: created.seq,
          action: created.action,
          severity: created.severity,
          entity_id: created.entity_id,
          device_id: created.device_id,
          ip_address: created.ip_address,
          created_at: created.created_at,
        },
        (auth) => auth.role === 'manager_dpo' || auth.role === 'team_lead'
      );
    }

    return created;
  });
}

/**
 * Synchronous insert helper strictly for initial seeding when no concurrent traffic exists.
 */
export function appendAuditLogSync(payload, { persist = false } = {}) {
  const last = queryOne('SELECT seq, entry_hash FROM audit_logs ORDER BY seq DESC LIMIT 1');
  const seq = last ? Number(last.seq) + 1 : 1;
  const prevHash = last ? last.entry_hash : 'GENESIS';
  const timestamp = payload.createdAt || new Date().toISOString();
  const id = `aud_${crypto.randomUUID().slice(0, 12)}`;
  const metadataJson = sanitizeMetadata(payload.metadata || {});

  const row = {
    seq,
    id,
    prev_hash: prevHash,
    actor_id: String(payload.actorId || 'system'),
    actor_role: String(payload.actorRole || 'system'),
    device_id: String(payload.deviceId || 'SYSTEM'),
    ip_address: String(payload.ipAddress || '10.24.0.15'),
    action: String(payload.action),
    entity_type: String(payload.entityType || 'system'),
    entity_id: String(payload.entityId || ''),
    severity: ['info', 'warning', 'critical'].includes(payload.severity) ? payload.severity : 'info',
    metadata_json: metadataJson,
    created_at: timestamp,
  };

  const entryHash = computeEntryHash(row);
  run(
    `INSERT INTO audit_logs
     (seq, id, prev_hash, entry_hash, actor_id, actor_role, device_id, ip_address, action, entity_type, entity_id, severity, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.seq,
      row.id,
      row.prev_hash,
      entryHash,
      row.actor_id,
      row.actor_role,
      row.device_id,
      row.ip_address,
      row.action,
      row.entity_type,
      row.entity_id,
      row.severity,
      row.metadata_json,
      row.created_at,
    ],
    { persist }
  );
  return { ...row, entry_hash: entryHash };
}

/**
 * Full cryptographic verification of the entire audit hash chain from seq=1 to head.
 */
export function verifyAuditChain() {
  const rows = queryAll('SELECT * FROM audit_logs ORDER BY seq ASC');
  let expectedPrev = 'GENESIS';
  let expectedSeq = 1;

  for (const row of rows) {
    if (Number(row.seq) !== expectedSeq) {
      return {
        valid: false,
        totalEntries: rows.length,
        brokenAtSeq: Number(row.seq),
        reason: `Sequence gap detected: expected ${expectedSeq}, found ${row.seq}`,
        headHash: rows.length ? rows[rows.length - 1].entry_hash : 'GENESIS',
        verifiedAt: new Date().toISOString(),
      };
    }

    if (row.prev_hash !== expectedPrev) {
      return {
        valid: false,
        totalEntries: rows.length,
        brokenAtSeq: Number(row.seq),
        reason: `prev_hash mismatch at seq ${row.seq}`,
        headHash: rows[rows.length - 1].entry_hash,
        verifiedAt: new Date().toISOString(),
      };
    }

    const recomputed = computeEntryHash(row);
    if (recomputed !== row.entry_hash) {
      return {
        valid: false,
        totalEntries: rows.length,
        brokenAtSeq: Number(row.seq),
        reason: `entry_hash tamper detected at seq ${row.seq}`,
        headHash: rows[rows.length - 1].entry_hash,
        verifiedAt: new Date().toISOString(),
      };
    }

    expectedPrev = row.entry_hash;
    expectedSeq += 1;
  }

  return {
    valid: true,
    totalEntries: rows.length,
    brokenAtSeq: null,
    reason: null,
    headHash: rows.length ? rows[rows.length - 1].entry_hash : 'GENESIS',
    verifiedAt: new Date().toISOString(),
  };
}
