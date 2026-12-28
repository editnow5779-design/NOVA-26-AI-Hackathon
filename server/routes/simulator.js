import crypto from 'node:crypto';
import { Router } from 'express';
import { queryAll, queryOne, run } from '../db/index.js';
import {
  encryptPii,
  blindHashPhone,
  blindHashEmail,
  maskPhone,
  maskEmail,
  generateContactToken,
  scrubRawPiiFromText,
} from '../security/crypto.js';
import { appendAuditLog } from '../security/audit.js';
import { accessGate } from '../security/accessGate.js';
import { getProgramLevel, selectCounsellor } from '../services/allocator.js';
import { ingestInbound } from '../services/gateway.js';
import { broadcastEvent } from '../services/events.js';

const router = Router();

const DEFAULT_CHECKLIST = {
  academic_docs: false,
  abc_id: false,
  deb_id: false,
  ugc_shortlist: false,
  photo_id: false,
  fee_emi_ack: false,
};

/**
 * Minimal masked student directory for the Student Simulator Drawer dropdown (zero raw PII).
 * Locked behind `accessGate` so no student names or masked phones leak to unauthorized IPs/devices.
 */
router.get('/students', accessGate, (req, res) => {
  const isCounsellor = req.auth.role === 'counsellor';
  const rows = isCounsellor
    ? queryAll(
        `SELECT id, contact_token, full_name, course_interest, language, age, is_minor, parental_consent_status, phone_masked, stage, assigned_counsellor_id, last_contacted_at, created_at
         FROM students
         WHERE assigned_counsellor_id = ?
         ORDER BY COALESCE(last_contacted_at, created_at) DESC
         LIMIT 25`,
        [req.auth.userId]
      )
    : queryAll(
        `SELECT id, contact_token, full_name, course_interest, language, age, is_minor, parental_consent_status, phone_masked, stage, assigned_counsellor_id, last_contacted_at, created_at
         FROM students
         ORDER BY COALESCE(last_contacted_at, created_at) DESC
         LIMIT 200`
      );
  res.json({
    students: rows.map((r) => ({
      id: r.id,
      contact_token: r.contact_token,
      full_name: r.full_name,
      course_interest: r.course_interest,
      language: r.language,
      age: Number(r.age),
      is_minor: Number(r.is_minor) === 1,
      parental_consent_status: r.parental_consent_status,
      phone_masked: r.phone_masked,
      stage: r.stage,
      assigned_counsellor_id: r.assigned_counsellor_id,
      last_activity_at: r.last_contacted_at || r.created_at,
    })),
  });
});

/**
 * Public Student Enquiry Form (External Ingress)
 * Encrypts PII at rest immediately, deduplicates via HMAC-SHA256 blind hash,
 * auto-allocates new leads, flags under-18 minors, and returns ONLY masked confirmation.
 */
router.post('/enquiry', async (req, res) => {
  const {
    full_name,
    phone,
    email = '',
    course_interest = 'Online MBA',
    language = 'EN',
    age = 24,
    source = 'Website',
    city = 'Gurgaon',
    state = 'Haryana',
    dpdp_consent = false,
    message = '',
  } = req.body || {};

  if (!dpdp_consent) {
    return res.status(400).json({
      error: 'DPDP Act notice consent checkbox is required to submit an admission enquiry.',
      code: 'CONSENT_REQUIRED',
    });
  }

  const cleanName = String(full_name || '').trim();
  const digits = String(phone || '').replace(/\D/g, '');
  if (!cleanName || digits.length < 10) {
    return res.status(400).json({
      error: 'Full Name and a valid 10-digit Indian mobile number are required.',
    });
  }

  const numericAge = Math.min(Math.max(Number(age) || 21, 14), 70);
  const safeEmail = email && String(email).includes('@')
    ? String(email).trim()
    : `${cleanName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8) || 'student'}@example.in`;
  const lang = language === 'HI' ? 'HI' : 'EN';
  const nowIso = new Date().toISOString();

  const pHash = blindHashPhone(digits);
  const existing = queryOne(
    `SELECT s.*, u.name AS counsellor_name
     FROM students s LEFT JOIN users u ON u.id = s.assigned_counsellor_id
     WHERE s.phone_blind_hash = ?`,
    [pHash]
  );

  // DEDUPLICATION PATH (matched purely by HMAC blind index — zero decryption!)
  if (existing) {
    const note = scrubRawPiiFromText(
      message || `Re-submitted enquiry via ${source} for ${course_interest}. Deduplicated by blind hash.`
    );
    await ingestInbound({
      studentId: existing.id,
      channel: source === 'Walk-in' ? 'walk_in' : 'web_chat',
      body: `[Duplicate Enquiry Merged] ${note}`,
      metadata: { deduplicated: true, source, requested_course: course_interest },
      actorContext: {
        actorId: 'student_simulator',
        actorRole: 'external',
        deviceId: 'PUBLIC-WEB-FORM',
        ip: '203.0.113.45',
        source: 'enquiry_dedup',
      },
    });

    await appendAuditLog({
      actorId: 'student_simulator',
      actorRole: 'external',
      deviceId: 'PUBLIC-WEB-FORM',
      ipAddress: '203.0.113.45',
      action: 'LEAD_DEDUPLICATED',
      entityType: 'student',
      entityId: existing.contact_token,
      severity: 'info',
      metadata: {
        matched_by: 'HMAC-SHA256 blind index',
        source,
        existing_counsellor: existing.counsellor_name,
      },
    });

    return res.status(200).json({
      deduplicated: true,
      message: 'Existing lead detected via encrypted blind index! Enquiry merged into existing timeline.',
      student: {
        id: existing.id,
        contact_token: existing.contact_token,
        full_name: existing.full_name,
        phone_masked: existing.phone_masked,
        email_masked: existing.email_masked,
        course_interest: existing.course_interest,
        language: existing.language,
        is_minor: Number(existing.is_minor) === 1,
        parental_consent_status: existing.parental_consent_status,
        assigned_counsellor_name: existing.counsellor_name,
      },
    });
  }

  // NEW LEAD CAPTURE + AUTO-ALLOCATION
  const allocation = selectCounsellor({ courseInterest: course_interest, language: lang });
  const isMinor = numericAge < 18 ? 1 : 0;
  const parentalStatus = isMinor ? 'pending' : 'not_required';
  const studentId = `stu_${crypto.randomBytes(4).toString('hex')}`;
  const contactToken = generateContactToken();
  const maskedPhone = maskPhone(digits);
  const maskedEmail = maskEmail(safeEmail);
  const slaDueAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(); // 2h SLA

  run(
    `INSERT INTO students (
      id, contact_token, full_name,
      phone_encrypted, phone_blind_hash, phone_masked,
      email_encrypted, email_blind_hash, email_masked,
      age, is_minor, dpdp_consent_given, dpdp_consent_at, dpdp_consent_source,
      parental_consent_status, course_interest, program_level, language,
      source, city, state, stage, assigned_counsellor_id, priority_score,
      sla_due_at, unread_count, ugc_deb_verified, deb_id_number, doc_checklist_json,
      last_contacted_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new_inquiry', ?, ?, ?, 1, 0, NULL, ?, ?, ?, ?)`,
    [
      studentId,
      contactToken,
      cleanName,
      encryptPii(digits),
      pHash,
      maskedPhone,
      encryptPii(safeEmail),
      blindHashEmail(safeEmail),
      maskedEmail,
      numericAge,
      isMinor,
      nowIso,
      `${source} Form`,
      parentalStatus,
      course_interest,
      getProgramLevel(course_interest),
      lang,
      source,
      city,
      state,
      allocation.counsellor?.id || 'usr_c_ananya',
      isMinor ? 92 : 82,
      slaDueAt,
      JSON.stringify(DEFAULT_CHECKLIST),
      nowIso,
      nowIso,
      nowIso,
    ]
  );

  // Write initial inbound event into unified timeline
  const introMsg =
    scrubRawPiiFromText(message) ||
    `Hi, I submitted an enquiry for ${course_interest} (${lang === 'HI' ? 'Hindi' : 'English'} counselling preferred).`;
  await ingestInbound({
    studentId,
    channel: source === 'Walk-in' ? 'walk_in' : source === 'Meta Ad' ? 'whatsapp' : 'web_chat',
    body: introMsg,
    metadata: { source, is_new_enquiry: true, dpdp_consent_verified: true },
    actorContext: {
      actorId: 'student_simulator',
      actorRole: 'external',
      deviceId: 'PUBLIC-WEB-FORM',
      ip: '203.0.113.45',
      source: 'enquiry_capture',
    },
  });

  await appendAuditLog({
    actorId: 'student_simulator',
    actorRole: 'external',
    deviceId: 'PUBLIC-WEB-FORM',
    ipAddress: '203.0.113.45',
    action: 'LEAD_CAPTURED',
    entityType: 'student',
    entityId: contactToken,
    severity: isMinor ? 'warning' : 'info',
    metadata: {
      course_interest,
      language: lang,
      source,
      is_minor: Boolean(isMinor),
      assigned_counsellor: allocation.counsellor?.name,
      encrypted_at_rest: 'AES-256-GCM',
    },
  });

  broadcastEvent(
    'lead_created',
    {
      studentId,
      contact_token: contactToken,
      full_name: cleanName,
      course_interest,
      assigned_counsellor_id: allocation.counsellor?.id || 'usr_c_ananya',
      is_minor: Boolean(isMinor),
    },
    (clientAuth) =>
      clientAuth.role !== 'counsellor' ||
      clientAuth.userId === (allocation.counsellor?.id || 'usr_c_ananya')
  );

  res.status(201).json({
    deduplicated: false,
    message: isMinor
      ? 'Lead captured (encrypted) and flagged as Under-18 Minor requiring Parental Consent!'
      : 'Lead captured, encrypted with AES-256-GCM, and auto-allocated.',
    allocation,
    student: {
      id: studentId,
      contact_token: contactToken,
      full_name: cleanName,
      phone_masked: maskedPhone,
      email_masked: maskedEmail,
      course_interest,
      program_level: getProgramLevel(course_interest),
      language: lang,
      source,
      city,
      state,
      stage: 'new_inquiry',
      age: numericAge,
      is_minor: Boolean(isMinor),
      dpdp_consent_given: true,
      dpdp_consent_at: nowIso,
      dpdp_consent_source: `${source} Form`,
      parental_consent_status: parentalStatus,
      assigned_counsellor_id: allocation.counsellor?.id || 'usr_c_ananya',
      assigned_counsellor_name: allocation.counsellor?.name,
      priority_score: isMinor ? 92 : 82,
      sla_due_at: slaDueAt,
      unread_count: 1,
      ugc_deb_verified: false,
      deb_id_number: null,
      doc_checklist: DEFAULT_CHECKLIST,
      event_count: 1,
      last_contacted_at: nowIso,
      last_activity_at: nowIso,
      stage_updated_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    initialEvent: {
      id: `evt_init_${studentId}`,
      student_id: studentId,
      channel: source === 'Walk-in' ? 'walk_in' : source === 'Meta Ad' ? 'whatsapp' : 'web_chat',
      direction: 'inbound',
      sender_type: 'student',
      subject: null,
      body: introMsg,
      status: 'received',
      metadata: { source, is_new_enquiry: true, dpdp_consent_verified: true },
      created_at: nowIso,
    },
  });
});

/**
 * Simulate an existing student sending an inbound WhatsApp or Web Chat message.
 */
router.post('/inbound', async (req, res) => {
  try {
    const { student_id, contact_token, channel = 'whatsapp', body } = req.body || {};
    if (!body || !String(body).trim()) {
      return res.status(400).json({ error: 'Message text is required.' });
    }
    const safeChannel = channel === 'web_chat' ? 'web_chat' : 'whatsapp';
    const event = await ingestInbound({
      studentId: student_id,
      contactToken: contact_token,
      channel: safeChannel,
      body: String(body).trim(),
      metadata: { simulated_from_drawer: true },
      actorContext: {
        actorId: 'student_simulator',
        actorRole: 'external',
        deviceId: safeChannel === 'whatsapp' ? 'META-WA-WEBHOOK' : 'WEBCHAT-WIDGET',
        ip: '203.0.113.45',
        source: 'student_simulator',
      },
    });
    res.status(201).json({ ok: true, event });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

export default router;
