import { queryAll, queryOne, run } from '../db/index.js';
import { isIpInCidr } from './ipCidr.js';
import { appendAuditLog } from './audit.js';

export const VALID_ROLES = new Set(['counsellor', 'team_lead', 'manager_dpo']);

const DEFAULT_ACTOR_BY_ROLE = {
  counsellor: 'usr_c_ananya',
  team_lead: 'usr_tl_rohan',
  manager_dpo: 'usr_dpo_meera',
};

/**
 * Evaluate IP CIDR + Registered Active Device + Role without side effects (used by /api/security/context).
 */
export function evaluateAccess(req) {
  const ip = String(req.headers['x-simulated-ip'] || '').trim();
  const deviceId = String(req.headers['x-device-id'] || '').trim();
  const role = String(req.headers['x-user-role'] || '').trim();
  const userId = String(req.headers['x-user-id'] || DEFAULT_ACTOR_BY_ROLE[role] || 'anonymous').trim();

  if (!ip) {
    return {
      allowed: false,
      code: 'NETWORK_DENIED',
      reason: 'Missing office network verification header (x-simulated-ip).',
      ip: 'MISSING',
      deviceId: deviceId || 'MISSING',
      role: role || 'MISSING',
      userId,
    };
  }

  const allowedCidrs = queryAll('SELECT id, cidr, label, branch FROM allowed_ips WHERE is_active = 1');
  const matchedCidr = allowedCidrs.find((entry) => isIpInCidr(ip, entry.cidr));

  if (!matchedCidr) {
    return {
      allowed: false,
      code: 'NETWORK_DENIED',
      reason: `IP address ${ip} is outside authorized office LAN CIDR ranges.`,
      ip,
      deviceId: deviceId || 'UNKNOWN',
      role: role || 'UNKNOWN',
      userId,
    };
  }

  if (!deviceId) {
    return {
      allowed: false,
      code: 'DEVICE_DENIED',
      reason: 'Missing registered office device ID (x-device-id).',
      ip,
      deviceId: 'MISSING',
      role: role || 'UNKNOWN',
      userId,
    };
  }

  const device = queryOne('SELECT * FROM office_devices WHERE device_id = ?', [deviceId]);
  if (!device) {
    return {
      allowed: false,
      code: 'DEVICE_DENIED',
      reason: `Device ${deviceId} is not registered in the Office Device Registry.`,
      ip,
      deviceId,
      role: role || 'UNKNOWN',
      userId,
    };
  }

  if (device.status !== 'active') {
    return {
      allowed: false,
      code: 'DEVICE_REVOKED',
      reason: `Device ${deviceId} (${device.label}) has been revoked by Manager / DPO.`,
      ip,
      deviceId,
      role: role || 'UNKNOWN',
      userId,
      device,
    };
  }

  if (!VALID_ROLES.has(role)) {
    return {
      allowed: false,
      code: 'ROLE_DENIED',
      reason: `Invalid or missing role header: '${role || 'NONE'}'.`,
      ip,
      deviceId,
      role: role || 'UNKNOWN',
      userId,
      device,
    };
  }

  const user = queryOne('SELECT id, name, role, branch, languages_json, specializations_json FROM users WHERE id = ?', [userId])
    || queryOne('SELECT id, name, role, branch, languages_json, specializations_json FROM users WHERE role = ? LIMIT 1', [role]);

  return {
    allowed: true,
    code: 'AUTHORIZED',
    ip,
    deviceId,
    role,
    userId: user ? user.id : userId,
    user,
    device,
    matchedCidr,
  };
}

/**
 * Hard Office Network + Active Device + Role enforcement middleware.
 * Every blocked request logs UNAUTHORIZED_ACCESS in the SHA-256 audit chain.
 */
export function accessGate(req, res, next) {
  const verdict = evaluateAccess(req);

  if (!verdict.allowed) {
    appendAuditLog({
      actorId: verdict.userId,
      actorRole: verdict.role,
      deviceId: verdict.deviceId,
      ipAddress: verdict.ip,
      action: 'UNAUTHORIZED_ACCESS',
      entityType: 'security_gate',
      entityId: req.originalUrl,
      severity: 'critical',
      metadata: {
        code: verdict.code,
        reason: verdict.reason,
        method: req.method,
        path: req.originalUrl,
      },
    })
      .then((auditEntry) => {
        res.status(403).json({
          error: '403 ACCESS DENIED — DPDP Security Policy Triggered',
          code: verdict.code,
          reason: verdict.reason,
          auditEventId: auditEntry.id,
          auditSeq: auditEntry.seq,
          timestamp: auditEntry.created_at,
          ip: verdict.ip,
          deviceId: verdict.deviceId,
        });
      })
      .catch(() => {
        res.status(403).json({
          error: '403 ACCESS DENIED — DPDP Security Policy Triggered',
          code: verdict.code,
          reason: verdict.reason,
        });
      });
    return;
  }

  // Update device last_seen_at softly without blocking response
  try {
    run(
      'UPDATE office_devices SET last_seen_at = ? WHERE device_id = ?',
      [new Date().toISOString(), verdict.deviceId],
      { persist: false }
    );
  } catch {
    // non-fatal
  }

  req.auth = verdict;
  next();
}

/**
 * Role-Based Access Control guard (runs after accessGate).
 */
export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    const role = req.auth?.role;
    if (!allowedRoles.includes(role)) {
      appendAuditLog({
        actorId: req.auth?.userId || 'unknown',
        actorRole: role || 'unknown',
        deviceId: req.auth?.deviceId || 'UNKNOWN',
        ipAddress: req.auth?.ip || '0.0.0.0',
        action: 'UNAUTHORIZED_ACCESS',
        entityType: 'rbac',
        entityId: req.originalUrl,
        severity: 'warning',
        metadata: {
          code: 'ROLE_FORBIDDEN',
          requiredRoles: allowedRoles,
          actualRole: role,
          method: req.method,
          path: req.originalUrl,
        },
      }).catch(() => {});

      res.status(403).json({
        error: 'Insufficient role permissions for this resource.',
        code: 'ROLE_FORBIDDEN',
        requiredRoles: allowedRoles,
        actualRole: role,
      });
      return;
    }
    next();
  };
}
