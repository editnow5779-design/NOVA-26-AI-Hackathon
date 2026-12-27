import { Router } from 'express';
import { CONFIG } from '../config.js';
import { evaluateAccess } from '../security/accessGate.js';
import { appendAuditLog } from '../security/audit.js';
import { addSseClient } from '../services/events.js';

const router = Router();

/**
 * Authenticated Server-Sent Events stream (`GET /api/events/stream`).
 * Gracefully degrades on serverless platforms (Vercel) where long-lived sockets are bounded.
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

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    const handshake = {
      ok: true,
      mode: CONFIG.IS_VERCEL ? 'serverless-short' : 'persistent',
      userId: verdict.userId,
      role: verdict.role,
      deviceId: verdict.deviceId,
      timestamp: new Date().toISOString(),
    };

    res.write(`event: connected\ndata: ${JSON.stringify(handshake)}\n\n`);

    // On Vercel serverless, send a clean handshake and end gracefully so functions never time out.
    if (CONFIG.IS_VERCEL) {
      res.end();
      return;
    }

    const remove = addSseClient({ res, auth: verdict });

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
  } catch {
    if (!res.headersSent) {
      res.status(204).end();
    }
  }
});

export default router;
