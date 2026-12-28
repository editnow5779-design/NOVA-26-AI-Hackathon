import crypto from 'node:crypto';
import { queryOne, run } from '../db/index.js';
import { decryptPiiToBuffer, wipeBuffer, scrubRawPiiFromText } from '../security/crypto.js';
import { appendAuditLog } from '../security/audit.js';
import { broadcastEvent } from './events.js';

export const VALID_CHANNELS = new Set([
  'call',
  'whatsapp',
  'sms',
  'email',
  'web_chat',
  'video',
  'walk_in',
]);

// Outbound channels strictly blocked for unverified under-18 minors under DPDP Sec 9
const MINOR_RESTRICTED_CHANNELS = new Set(['call', 'whatsapp', 'sms', 'email', 'video', 'web_chat']);

/**
 * Single Omnichannel Gateway — Outbound Dispatch
 * Resolves contact_token strictly inside server memory, decrypts AES-256-GCM ciphertext into a Buffer,
 * executes simulated provider adapter, zeroes the Buffer in `finally`, and writes a sanitized row to `channel_events`.
 */
export async function dispatchOutbound({
  studentId,
  contactToken,
  channel,
  subject = null,
  body = '',
  templateCode = null,
  metadata = {},
  auth,
}) {
  if (!VALID_CHANNELS.has(channel)) {
    const err = new Error(`Unsupported channel: ${channel}`);
    err.status = 400;
    err.code = 'INVALID_CHANNEL';
    throw err;
  }

  const student = studentId
    ? queryOne('SELECT * FROM students WHERE id = ?', [studentId])
    : queryOne('SELECT * FROM students WHERE contact_token = ?', [contactToken]);

  if (!student) {
    const err = new Error('Student record not found for provided identifier/token.');
    err.status = 404;
    err.code = 'STUDENT_NOT_FOUND';
    throw err;
  }

  if (contactToken && student.contact_token !== contactToken) {
    const err = new Error('contact_token mismatch.');
    err.status = 403;
    err.code = 'TOKEN_MISMATCH';
    throw err;
  }

  // Strict row-level RBAC: counsellors may only message leads assigned to them
  if (auth.role === 'counsellor' && student.assigned_counsellor_id !== auth.userId) {
    await appendAuditLog({
      actorId: auth.userId,
      actorRole: auth.role,
      deviceId: auth.deviceId,
      ipAddress: auth.ip,
      action: 'UNAUTHORIZED_ACCESS',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'critical',
      metadata: {
        code: 'LEAD_OWNERSHIP_DENIED',
        channel,
        assigned_counsellor_id: student.assigned_counsellor_id,
        attempted_by: auth.userId,
      },
    });
    const err = new Error('Access denied: counsellors may only contact leads assigned to them.');
    err.status = 403;
    err.code = 'LEAD_OWNERSHIP_DENIED';
    throw err;
  }

  // DPDP Consent Withdrawal Guard (Right to Withdraw / Erasure)
  if (Number(student.dpdp_consent_given) === 0 && MINOR_RESTRICTED_CHANNELS.has(channel)) {
    await appendAuditLog({
      actorId: auth.userId,
      actorRole: auth.role,
      deviceId: auth.deviceId,
      ipAddress: auth.ip,
      action: 'CONSENT_WITHDRAWN_BLOCKED',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'warning',
      metadata: {
        channel,
        reason: 'DPDP Act Sec 6(4): Student has withdrawn consent; outbound communication is halted.',
      },
    });
    const err = new Error(
      `DPDP Consent Guard: ${student.full_name} withdrew consent. Outreach via ${channel.toUpperCase()} is locked.`
    );
    err.status = 403;
    err.code = 'CONSENT_WITHDRAWN';
    throw err;
  }

  // DPDP Under-18 Minor Protection Guard
  if (
    Number(student.is_minor) === 1 &&
    student.parental_consent_status !== 'verified' &&
    MINOR_RESTRICTED_CHANNELS.has(channel)
  ) {
    await appendAuditLog({
      actorId: auth.userId,
      actorRole: auth.role,
      deviceId: auth.deviceId,
      ipAddress: auth.ip,
      action: 'MINOR_OUTREACH_BLOCKED',
      entityType: 'student',
      entityId: student.contact_token,
      severity: 'warning',
      metadata: {
        channel,
        age: student.age,
        parental_consent_status: student.parental_consent_status,
        reason: 'DPDP Act Sec 9 requires Verifiable Parental Consent before contacting minors.',
      },
    });

    const err = new Error(
      `DPDP Minor Guard: ${student.full_name} (Age ${student.age}) requires verified parental consent before ${channel.toUpperCase()} outreach.`
    );
    err.status = 403;
    err.code = 'MINOR_CONSENT_REQUIRED';
    throw err;
  }

  // In-memory resolution of opaque contact_token -> encrypted blob -> ephemeral Buffer
  let targetBuf = null;
  let providerResult = {};
  let eventStatus = 'sent';
  let direction = 'outbound';
  let senderType = 'counsellor';
  const nowIso = new Date().toISOString();

  try {
    const needsEmail = channel === 'email';
    if (channel !== 'walk_in' && channel !== 'web_chat') {
      targetBuf = decryptPiiToBuffer(needsEmail ? student.email_encrypted : student.phone_encrypted);
    }

    // Simulated direct-API provider execution (never leaks targetBuf outside server RAM)
    switch (channel) {
      case 'call': {
        const durationSec = Math.max(0, Number(metadata.durationSec || 0));
        const outcome = metadata.outcome || 'Connected — Follow-up Scheduled';
        const transcript = scrubRawPiiFromText(
          metadata.transcript ||
            body ||
            `Counsellor discussed ${student.course_interest} eligibility, UGC-DEB recognition, and flexible EMI options. Student asked to share the brochure and DEB-ID guide.`
        );
        providerResult = {
          provider: 'Asterisk SIP Office Bridge',
          bridge_leg: `sip:${auth.deviceId}@pbx.educrm.internal`,
          masked_destination: student.phone_masked,
          call_sid: `SIP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          duration_sec: durationSec,
          outcome,
          transcript_summary: transcript,
        };
        eventStatus = 'completed';
        break;
      }
      case 'whatsapp': {
        providerResult = {
          provider: 'Meta Cloud WhatsApp API (Direct)',
          wamid: `wamid.${crypto.randomBytes(6).toString('hex')}`,
          masked_destination: student.phone_masked,
          delivery_tick: 'read',
          template_code: templateCode || null,
        };
        eventStatus = 'read';
        break;
      }
      case 'sms': {
        providerResult = {
          provider: 'DLT Transactional SMS Gateway',
          dlt_template_id: metadata.dltTemplateId || '1107168923410092',
          sender_id: 'EDUCRM',
          masked_destination: student.phone_masked,
          msg_id: `SMS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        };
        eventStatus = 'delivered';
        break;
      }
      case 'email': {
        providerResult = {
          provider: 'AWS SES (ap-south-1)',
          message_id: `<${crypto.randomUUID()}@educrm.in>`,
          masked_destination: student.email_masked,
          attachments: Array.isArray(metadata.attachments) ? metadata.attachments : [],
        };
        eventStatus = 'delivered';
        break;
      }
      case 'web_chat': {
        providerResult = {
          provider: 'EduCRM Live Web Chat Socket',
          session_id: `wc_${student.contact_token.slice(-8)}`,
        };
        eventStatus = 'delivered';
        break;
      }
      case 'video': {
        const roomSlug = `EduCRM-${student.course_interest.replace(/[^a-zA-Z0-9]/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const inviteParent = Boolean(metadata.inviteParent);
        providerResult = {
          provider: 'Self-hosted Jitsi Meet (WebRTC)',
          room_name: roomSlug,
          room_url: `https://meet.educrm.internal/${roomSlug}`,
          invite_parent: inviteParent,
          scheduled_for: metadata.scheduledFor || 'Instant Room',
        };
        eventStatus = 'scheduled';
        break;
      }
      case 'walk_in': {
        direction = 'in_person';
        senderType = 'front_desk';
        providerResult = {
          provider: 'Front-Desk Check-In Console',
          branch: metadata.branch || 'Gurgaon HQ — Cyber Hub',
          visitor_badge_id: metadata.visitorBadgeId || `VIS-${Math.floor(1000 + Math.random() * 9000)}`,
          parent_accompanying: Boolean(metadata.parentAccompanying),
          checked_in_at: nowIso,
        };
        eventStatus = 'checked_in';
        break;
      }
      default:
        break;
    }
  } finally {
    // Explicit in-memory plaintext wipe — zero residue after provider dispatch
    if (targetBuf) {
      wipeBuffer(targetBuf);
    }
  }

  const sanitizedBody = scrubRawPiiFromText(body || subject || `${channel.toUpperCase()} interaction logged.`);
  const sanitizedSubject = subject ? scrubRawPiiFromText(subject) : null;
  const eventId = `evt_${crypto.randomUUID().slice(0, 12)}`;

  run(
    `INSERT INTO channel_events
     (id, student_id, channel, direction, sender_type, actor_id, subject, body, template_code, status, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      eventId,
      student.id,
      channel,
      direction,
      senderType,
      auth.userId,
      sanitizedSubject,
      sanitizedBody,
      templateCode || null,
      eventStatus,
      JSON.stringify(providerResult),
      nowIso,
    ]
  );

  // Update last_contacted_at & clear unread indicator
  run(
    'UPDATE students SET last_contacted_at = ?, unread_count = 0, updated_at = ? WHERE id = ?',
    [nowIso, nowIso, student.id]
  );

  await appendAuditLog({
    actorId: auth.userId,
    actorRole: auth.role,
    deviceId: auth.deviceId,
    ipAddress: auth.ip,
    action: 'CHANNEL_OUTBOUND',
    entityType: 'channel_event',
    entityId: eventId,
    severity: 'info',
    metadata: {
      student_token: student.contact_token,
      channel,
      direction,
      template_code: templateCode || null,
      in_memory_wiped: true,
    },
  });

  const createdEvent = {
    id: eventId,
    student_id: student.id,
    contact_token: student.contact_token,
    channel,
    direction,
    sender_type: senderType,
    actor_id: auth.userId,
    actor_name: auth.user?.name || 'Counsellor',
    subject: sanitizedSubject,
    body: sanitizedBody,
    template_code: templateCode || null,
    status: eventStatus,
    metadata: providerResult,
    created_at: nowIso,
  };

  broadcastEvent(
    'channel_event',
    { studentId: student.id, event: createdEvent },
    (clientAuth) =>
      clientAuth.role !== 'counsellor' || clientAuth.userId === student.assigned_counsellor_id
  );

  return {
    event: createdEvent,
    memoryWipeVerified: true,
  };
}

/**
 * Single Omnichannel Gateway — Inbound Event Ingestion
 */
export async function ingestInbound({
  studentId,
  contactToken,
  channel = 'whatsapp',
  body = '',
  subject = null,
  metadata = {},
  actorContext = {},
}) {
  if (!['whatsapp', 'web_chat', 'sms', 'email', 'call', 'walk_in'].includes(channel)) {
    const err = new Error(`Unsupported inbound channel: ${channel}`);
    err.status = 400;
    throw err;
  }

  const student = studentId
    ? queryOne('SELECT * FROM students WHERE id = ?', [studentId])
    : queryOne('SELECT * FROM students WHERE contact_token = ?', [contactToken]);

  if (!student) {
    const err = new Error('Student not found.');
    err.status = 404;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const sanitizedBody = scrubRawPiiFromText(body || 'Inbound message received.');
  const sanitizedSubject = subject ? scrubRawPiiFromText(subject) : null;
  const eventId = `evt_${crypto.randomUUID().slice(0, 12)}`;

  const meta = {
    provider: channel === 'whatsapp' ? 'Meta Cloud Webhook' : 'EduCRM Web Chat Widget',
    masked_sender: channel === 'email' ? student.email_masked : student.phone_masked,
    ...metadata,
  };

  run(
    `INSERT INTO channel_events
     (id, student_id, channel, direction, sender_type, actor_id, subject, body, template_code, status, metadata_json, created_at)
     VALUES (?, ?, ?, 'inbound', 'student', ?, ?, ?, NULL, 'received', ?, ?)`,
    [eventId, student.id, channel, student.contact_token, sanitizedSubject, sanitizedBody, JSON.stringify(meta), nowIso]
  );

  run(
    'UPDATE students SET last_contacted_at = ?, unread_count = unread_count + 1, updated_at = ? WHERE id = ?',
    [nowIso, nowIso, student.id]
  );

  await appendAuditLog({
    actorId: actorContext.actorId || 'student_ingress',
    actorRole: actorContext.actorRole || 'external',
    deviceId: actorContext.deviceId || 'WEBHOOK-GW',
    ipAddress: actorContext.ip || '10.24.0.15',
    action: 'CHANNEL_INBOUND',
    entityType: 'channel_event',
    entityId: eventId,
    severity: 'info',
    metadata: {
      student_token: student.contact_token,
      channel,
      source: actorContext.source || 'gateway_inbound',
    },
  });

  const createdInbound = {
    id: eventId,
    student_id: student.id,
    contact_token: student.contact_token,
    channel,
    direction: 'inbound',
    sender_type: 'student',
    subject: sanitizedSubject,
    body: sanitizedBody,
    status: 'received',
    metadata: meta,
    created_at: nowIso,
  };

  broadcastEvent(
    'channel_event',
    { studentId: student.id, event: createdInbound },
    (clientAuth) =>
      clientAuth.role !== 'counsellor' || clientAuth.userId === student.assigned_counsellor_id
  );

  return createdInbound;
}
