import crypto from 'node:crypto';
import { Router } from 'express';
import { CONFIG } from '../config.js';
import { queryOne } from '../db/index.js';
import { evaluateAccess, accessGate } from '../security/accessGate.js';
import { appendAuditLog } from '../security/audit.js';

const router = Router();

// Demo staff credential store (matches seeded staff accounts in server/seed.js)
// Passwords are hashed with SHA-256 and compared via crypto.timingSafeEqual.
const DEMO_ACCOUNTS = [
  {
    email: 'ananya@educrm.in',
    userId: 'usr_c_ananya',
    role: 'counsellor',
    passwordHash: crypto.createHash('sha256').update('EduCRM@2026').digest(),
  },
  {
    email: 'rohan@educrm.in',
    userId: 'usr_tl_rohan',
    role: 'team_lead',
    passwordHash: crypto.createHash('sha256').update('EduCRM@2026').digest(),
  },
  {
    email: 'meera@educrm.in',
    userId: 'usr_dpo_meera',
    role: 'manager_dpo',
    passwordHash: crypto.createHash('sha256').update('EduCRM@2026').digest(),
  },
];

const SIGNING_KEY = crypto
  .createHash('sha256')
  .update(`session:${CONFIG.PII_ENCRYPTION_KEY}`)
  .digest();

function signSessionToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_KEY).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function safeComparePassword(candidate, expectedHashBuf) {
  const candBuf = crypto.createHash('sha256').update(String(candidate || '')).digest();
  if (candBuf.length !== expectedHashBuf.length) return false;
  return crypto.timingSafeEqual(candBuf, expectedHashBuf);
}

/**
 * POST /api/auth/login
 * 1) Strictly enforces Office IP CIDR + Registered Active Device via `evaluateAccess`.
 * 2) Verifies demo staff credentials using constant-time digest comparison.
 * 3) Returns HMAC-SHA256 signed session token + staff profile, and logs to audit chain.
 */
router.post('/login', async (req, res) => {
  const ip = String(req.headers['x-simulated-ip'] || '').trim();
  const deviceId = String(req.headers['x-device-id'] || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  // Pre-check Office Network & Registered Active Device BEFORE verifying credentials
  const gateCheck = evaluateAccess({
    headers: {
      'x-simulated-ip': ip,
      'x-device-id': deviceId,
      'x-user-role': 'counsellor',
      'x-user-id': 'login_attempt',
    },
  });

  if (!gateCheck.allowed) {
    const audit = await appendAuditLog({
      actorId: email || 'anonymous',
      actorRole: 'external',
      deviceId: gateCheck.deviceId,
      ipAddress: gateCheck.ip,
      action: 'UNAUTHORIZED_ACCESS',
      entityType: 'auth_login',
      entityId: email || 'unknown',
      severity: 'critical',
      metadata: {
        code: gateCheck.code,
        reason: gateCheck.reason,
        stage: 'pre_auth_device_gate',
      },
    });

    return res.status(403).json({
      error: '403 ACCESS DENIED — DPDP Security Policy Triggered',
      code: gateCheck.code,
      reason: gateCheck.reason,
      ip: gateCheck.ip,
      deviceId: gateCheck.deviceId,
      auditEventId: audit.id,
      auditSeq: audit.seq,
    });
  }

  const account = DEMO_ACCOUNTS.find((a) => a.email === email);
  const valid = Boolean(account && safeComparePassword(password, account.passwordHash));

  if (!valid) {
    await appendAuditLog({
      actorId: email || 'unknown',
      actorRole: 'external',
      deviceId,
      ipAddress: ip,
      action: 'LOGIN_FAILED',
      entityType: 'auth_login',
      entityId: email || 'missing_email',
      severity: 'warning',
      metadata: {
        reason: 'Invalid staff email or password.',
      },
    });

    return res.status(401).json({
      error: 'Invalid email or password. Use one of the demo test credentials below.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  const user = queryOne(
    'SELECT id, name, email_masked, role, branch, languages_json, specializations_json FROM users WHERE id = ?',
    [account.userId]
  );

  if (!user) {
    return res.status(401).json({
      error: 'Staff account not found in database. Run npm run seed.',
      code: 'ACCOUNT_MISSING',
    });
  }

  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  const token = signSessionToken({
    sub: user.id,
    role: user.role,
    deviceId,
    ip,
    iat: issuedAt,
    exp: expiresAt,
  });

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    deviceId,
    ipAddress: ip,
    action: 'LOGIN_SUCCESS',
    entityType: 'auth_login',
    entityId: user.id,
    severity: 'info',
    metadata: {
      email_masked: user.email_masked,
      branch: user.branch,
      device_label: gateCheck.device?.label,
    },
  });

  res.json({
    ok: true,
    token,
    expiresAt,
    user: {
      id: user.id,
      name: user.name,
      email: account.email,
      email_masked: user.email_masked,
      role: user.role,
      branch: user.branch,
      languages: JSON.parse(user.languages_json || '[]'),
      specializations: JSON.parse(user.specializations_json || '[]'),
    },
  });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', accessGate, async (req, res) => {
  await appendAuditLog({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    deviceId: req.auth.deviceId,
    ipAddress: req.auth.ip,
    action: 'LOGOUT',
    entityType: 'auth_session',
    entityId: req.auth.userId,
    severity: 'info',
    metadata: {
      branch: req.auth.device?.branch,
    },
  });

  res.json({ ok: true });
});

export default router;
