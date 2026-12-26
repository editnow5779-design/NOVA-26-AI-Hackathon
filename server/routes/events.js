import { Router } from 'express';
import { evaluateAccess } from '../security/accessGate.js';
import { appendAuditLog } from '../security/audit.js';
import { addSseClient } from '../services/events.js';

const router = Router();

/**
 * Authenticated Server-Sent Events stream (`GET /api/events/stream`).
 * Because browser EventSource cannot attach custom HTTP headers, this route validates
 * office IP, device ID, role, and user ID from query params (or headers if provided)
 * through the exact same `evaluateAccess` policy gate.
 */
router.get('/stream', async (req, res) => {
  const syntheticReq = {
    headers: {
      'x-simulated-ip': req.headers['x-simulated-ip'] || req.query.ip || '',
      'x-device-id': req.headers['x-device-id'] || req.query.deviceId || '',
      'x-user-role': req.headers['x-user-role'] || req.query.role || '',
      'x-user-id': req.headers['x-user-id'] || req.query.userId || '',
    },
  };

  const verdict = evaluateAccess(syntheticReq);

  if (!verdict.allowed) {
    await appendAuditLog({
      actorId: verdict.userId,
      actorRole: verdict.role,
      deviceId: verdict.deviceId,
      ipAddress: verdict.ip,
      action: 'UNAUTHORIZED_ACCESS',
      entityType: 'sse_stream',
      entityId: '/api/events/stream',
      severity: 'critical',
      metadata: {
        code: verdict.code,
        reason: verdict.reason,
        method: 'GET',
      },
    }).catch(() => {});

    res.status(403).json({
      error: '403 ACCESS DENIED — DPDP Security Policy Triggered',
      code: verdict.code,
      reason: verdict.reason,
    });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const remove = addSseClient({ res, auth: verdict });

  // Send initial connected handshake
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      ok: true,
      userId: verdict.userId,
      role: verdict.role,
      deviceId: verdict.deviceId,
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  // Keep-alive heartbeat every 25s
  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      remove();
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    remove();
  });
});

export default router;
