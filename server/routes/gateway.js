import { Router } from 'express';
import { queryAll, queryOne } from '../db/index.js';
import { accessGate } from '../security/accessGate.js';
import { dispatchOutbound, ingestInbound } from '../services/gateway.js';
import { generateCopilotDraft, generateLeadInsights } from '../services/copilot.js';

const router = Router();

// Single Omnichannel Gateway — Outbound (all 7 channels)
router.post('/outbound', accessGate, async (req, res) => {
  try {
    const { student_id, contact_token, channel, subject, body, template_code, metadata } = req.body || {};
    const result = await dispatchOutbound({
      studentId: student_id,
      contactToken: contact_token,
      channel,
      subject,
      body,
      templateCode: template_code,
      metadata: metadata || {},
      auth: req.auth,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message || 'Gateway outbound error',
      code: err.code || 'GATEWAY_ERROR',
    });
  }
});

// Single Omnichannel Gateway — Authenticated Inbound
router.post('/inbound', accessGate, async (req, res) => {
  try {
    const { student_id, contact_token, channel, subject, body, metadata } = req.body || {};
    const event = await ingestInbound({
      studentId: student_id,
      contactToken: contact_token,
      channel: channel || 'whatsapp',
      subject,
      body,
      metadata: metadata || {},
      actorContext: {
        actorId: req.auth.userId,
        actorRole: req.auth.role,
        deviceId: req.auth.deviceId,
        ip: req.auth.ip,
        source: 'authenticated_inbound',
      },
    });
    res.status(201).json({ event });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Gateway inbound error' });
  }
});

// AI Counsellor Co-Pilot — Human-in-the-Loop reply suggestion
router.post('/copilot', accessGate, (req, res) => {
  const { student_id, channel = 'whatsapp' } = req.body || {};
  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [student_id, student_id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  const recentEvents = queryAll(
    'SELECT channel, direction, body, created_at FROM channel_events WHERE student_id = ? ORDER BY created_at DESC LIMIT 6',
    [student.id]
  );

  const suggestion = generateCopilotDraft({ student, channel, recentEvents });
  res.json(suggestion);
});

// AI Counsellor Co-Pilot — Zero-PII Lead Intent Score, Summary & Next-Best Action
router.post('/insights', accessGate, (req, res) => {
  const { student_id } = req.body || {};
  const student = queryOne('SELECT * FROM students WHERE id = ? OR contact_token = ?', [student_id, student_id]);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  if (req.auth.role === 'counsellor' && student.assigned_counsellor_id !== req.auth.userId) {
    return res.status(403).json({
      error: 'Access denied: counsellors may only inspect leads assigned to them.',
      code: 'LEAD_OWNERSHIP_DENIED',
    });
  }

  const recentEvents = queryAll(
    'SELECT channel, direction, body, created_at FROM channel_events WHERE student_id = ? ORDER BY created_at DESC LIMIT 8',
    [student.id]
  );

  const insights = generateLeadInsights({ student, recentEvents });
  res.json(insights);
});

export default router;
