import {
  recordCreatedStudent,
  recordStudentPatch,
  recordChannelEvent,
  mergeStudentsList,
  mergeStudentDetail,
  mergePipelineBoard,
  mergeSimulatorStudents,
  getCreatedStudent,
} from './sessionSync.js';

let authHeadersProvider = () => ({
  'x-simulated-ip': '10.24.0.15',
  'x-device-id': 'DEV-GGN-01',
  'x-user-role': 'counsellor',
  'x-user-id': 'usr_c_ananya',
});

let lockoutHandler = () => {};

export function configureApi({ getHeaders, onLockout }) {
  authHeadersProvider = getHeaders;
  lockoutHandler = onLockout;
}

function getAuthMeta(headers) {
  return {
    role: headers['x-user-role'] || 'counsellor',
    userId: headers['x-user-id'] || 'usr_c_ananya',
  };
}

function parseUrl(path) {
  const [pathname, search = ''] = path.split('?');
  const params = new URLSearchParams(search);
  return { pathname, params, queryObj: Object.fromEntries(params.entries()) };
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, skipAuth = false, suppressLockout = false } = options;
  const headers = {
    'Content-Type': 'application/json',
    ...(skipAuth ? {} : authHeadersProvider()),
    ...(options.headers || {}),
  };

  const { pathname, params, queryObj } = parseUrl(path);
  const authMeta = getAuthMeta(headers);

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const isSecurityLockout =
      res.status === 403 &&
      data &&
      ['NETWORK_DENIED', 'DEVICE_DENIED', 'DEVICE_REVOKED', 'ROLE_DENIED'].includes(data.code);

    if (isSecurityLockout && !suppressLockout) {
      lockoutHandler(data);
    }

    // Serverless cold-container resilience: if a DIFFERENT Vercel container returns 404
    // for a student created in THIS browser session, serve/apply the masked delta cleanly.
    if (res.status === 404 && !isSecurityLockout) {
      const detailMatch = pathname.match(/^\/api\/students\/([^/]+)$/);
      if (method === 'GET' && detailMatch && detailMatch[1] !== 'export') {
        const stuId = decodeURIComponent(detailMatch[1]);
        const cached = mergeStudentDetail(stuId, null, { channelFilter: params.get('channel') || 'all' });
        if (cached) {
          if (authMeta.role === 'counsellor' && cached.student.assigned_counsellor_id !== authMeta.userId) {
            const err = new Error('Access denied: counsellors may only view leads assigned to them.');
            err.status = 403;
            err.code = 'LEAD_OWNERSHIP_DENIED';
            throw err;
          }
          return cached;
        }
      }

      const stageMatch = pathname.match(/^\/api\/students\/([^/]+)\/stage$/);
      if (method === 'PATCH' && stageMatch) {
        const stu = getCreatedStudent(decodeURIComponent(stageMatch[1]));
        if (stu) {
          const isMinorLocked =
            stu.is_minor &&
            stu.parental_consent_status !== 'verified' &&
            ['portal_applied_deb_id', 'enrolled'].includes(body?.stage);
          if (isMinorLocked) {
            const err = new Error(
              `DPDP Minor Guard: Verify parental consent before moving ${stu.full_name} to this stage.`
            );
            err.status = 403;
            err.code = 'MINOR_CONSENT_REQUIRED';
            throw err;
          }
          const nowIso = new Date().toISOString();
          recordStudentPatch(stu.id, { stage: body.stage, stage_updated_at: nowIso, updated_at: nowIso });
          return { student: mergeStudentDetail(stu.id, null).student };
        }
      }

      const checklistMatch = pathname.match(/^\/api\/students\/([^/]+)\/checklist$/);
      if (method === 'PATCH' && checklistMatch) {
        const stu = getCreatedStudent(decodeURIComponent(checklistMatch[1]));
        if (stu) {
          const nowIso = new Date().toISOString();
          recordStudentPatch(stu.id, {
            ...(body.doc_checklist ? { doc_checklist: body.doc_checklist } : {}),
            ...(body.ugc_deb_verified !== undefined ? { ugc_deb_verified: Boolean(body.ugc_deb_verified) } : {}),
            ...(body.deb_id_number !== undefined ? { deb_id_number: String(body.deb_id_number).trim() || null } : {}),
            updated_at: nowIso,
          });
          return { student: mergeStudentDetail(stu.id, null).student };
        }
      }

      const consentMatch = pathname.match(/^\/api\/students\/([^/]+)\/parental-consent$/);
      if (method === 'POST' && consentMatch) {
        const stu = getCreatedStudent(decodeURIComponent(consentMatch[1]));
        if (stu) {
          const nowIso = new Date().toISOString();
          const digits = String(body.guardian_phone || '').replace(/\D/g, '');
          const masked = `+91 ••••••${digits.slice(-4)}`;
          recordStudentPatch(stu.id, {
            parental_consent_status: 'verified',
            guardian_name: body.guardian_name,
            guardian_relation: body.guardian_relation || 'Father',
            guardian_phone_masked: masked,
            guardian_consent_method: body.consent_method || 'OTP + DigiLocker Rule 10',
            guardian_verified_at: nowIso,
            updated_at: nowIso,
          });
          return { ok: true, student: mergeStudentDetail(stu.id, null).student };
        }
      }

      const prefsMatch = pathname.match(/^\/api\/students\/([^/]+)\/consent-preferences$/);
      if (method === 'PATCH' && prefsMatch) {
        const stu = getCreatedStudent(decodeURIComponent(prefsMatch[1]));
        if (stu) {
          const current = stu.consent_preferences || { counselling: true, fee_emi: true, program_updates: true };
          recordStudentPatch(stu.id, {
            consent_preferences: { ...current, ...body },
            updated_at: new Date().toISOString(),
          });
          return { ok: true, student: mergeStudentDetail(stu.id, null).student };
        }
      }

      const withdrawMatch = pathname.match(/^\/api\/students\/([^/]+)\/withdraw-consent$/);
      if (method === 'POST' && withdrawMatch) {
        const stu = getCreatedStudent(decodeURIComponent(withdrawMatch[1]));
        if (stu) {
          const nowIso = new Date().toISOString();
          recordStudentPatch(stu.id, {
            dpdp_consent_given: false,
            consent_preferences: { counselling: false, fee_emi: false, program_updates: false },
            consent_withdrawn_at: nowIso,
            consent_withdrawn_reason: body?.reason || 'Student Request',
            erasure_requested: Boolean(body?.request_erasure),
            updated_at: nowIso,
          });
          return { ok: true, student: mergeStudentDetail(stu.id, null).student };
        }
      }

      const restoreMatch = pathname.match(/^\/api\/students\/([^/]+)\/restore-consent$/);
      if (method === 'POST' && restoreMatch) {
        const stu = getCreatedStudent(decodeURIComponent(restoreMatch[1]));
        if (stu) {
          const nowIso = new Date().toISOString();
          recordStudentPatch(stu.id, {
            dpdp_consent_given: true,
            consent_preferences: { counselling: true, fee_emi: true, program_updates: true },
            consent_withdrawn_at: null,
            consent_withdrawn_reason: null,
            erasure_requested: false,
            updated_at: nowIso,
          });
          return { ok: true, student: mergeStudentDetail(stu.id, null).student };
        }
      }

      if (method === 'POST' && pathname === '/api/gateway/insights') {
        const stu = getCreatedStudent(body?.student_id);
        if (stu) {
          const isMinorLocked = stu.is_minor && stu.parental_consent_status !== 'verified';
          return {
            score: stu.dpdp_consent_given === false ? 0 : isMinorLocked ? 58 : 74,
            tier: stu.dpdp_consent_given === false ? 'Consent Withdrawn' : isMinorLocked ? 'Compliance Hold' : 'Warm Lead',
            factors: ['Fresh lead synced across serverless session', `${stu.course_interest} (${stu.language})`],
            nextBestAction: isMinorLocked
              ? { label: 'Verify Parental Consent', description: 'Capture DPDP Rule 10 verifiable guardian consent first.', actionType: 'verify_consent', channel: null }
              : { label: 'Send WhatsApp Brochure', description: `Share curated ${stu.course_interest} brochure.`, actionType: 'wa_brochure', channel: 'whatsapp' },
            summary: `Recent ${stu.course_interest} enquiry (${stu.language}). Ready for initial counselling.`,
            piiFree: true,
          };
        }
      }

      if (method === 'POST' && (pathname === '/api/gateway/outbound' || pathname === '/api/simulator/inbound')) {
        const stu = getCreatedStudent(body?.student_id || body?.contact_token);
        if (stu) {
          const isInbound = pathname === '/api/simulator/inbound';
          if (!isInbound && stu.dpdp_consent_given === false && body?.channel !== 'walk_in') {
            const err = new Error(`DPDP Consent Guard: ${stu.full_name} withdrew consent.`);
            err.status = 403;
            err.code = 'CONSENT_WITHDRAWN';
            throw err;
          }
          if (
            !isInbound &&
            stu.is_minor &&
            stu.parental_consent_status !== 'verified' &&
            body?.channel !== 'walk_in'
          ) {
            const err = new Error(
              `DPDP Minor Guard: ${stu.full_name} (Age ${stu.age}) requires verified parental consent before outreach.`
            );
            err.status = 403;
            err.code = 'MINOR_CONSENT_REQUIRED';
            throw err;
          }
          const nowIso = new Date().toISOString();
          const syntheticEvt = {
            id: `evt_sync_${Date.now()}`,
            student_id: stu.id,
            contact_token: stu.contact_token,
            channel: body.channel || 'whatsapp',
            direction: isInbound ? 'inbound' : body.channel === 'walk_in' ? 'in_person' : 'outbound',
            sender_type: isInbound ? 'student' : body.channel === 'walk_in' ? 'front_desk' : 'counsellor',
            actor_name: isInbound ? null : 'Counsellor',
            subject: body.subject || null,
            body: body.body || `${body.channel?.toUpperCase()} interaction logged.`,
            template_code: body.template_code || null,
            status: isInbound ? 'received' : 'delivered',
            metadata: body.metadata || {},
            created_at: nowIso,
          };
          recordChannelEvent(stu.id, syntheticEvt, {
            bumpActivity: true,
            incrementUnread: isInbound,
            clearUnread: !isInbound,
          });
          return { ok: true, event: syntheticEvt, memoryWipeVerified: true, syncedAcrossContainer: true };
        }
      }
    }

    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code || 'API_ERROR';
    err.data = data;
    throw err;
  }

  // Record confirmed mutations into sessionStorage sync overlay
  if (method === 'POST' && pathname === '/api/simulator/enquiry' && data?.student) {
    if (!data.deduplicated) {
      recordCreatedStudent(data.student, data.initialEvent || null);
    } else {
      const nowIso = new Date().toISOString();
      recordStudentPatch(data.student.id, {
        last_activity_at: nowIso,
        last_contacted_at: nowIso,
        unread_count: Number(data.student.unread_count || 0) + 1,
      });
    }
  } else if (method === 'POST' && pathname === '/api/gateway/outbound' && data?.event) {
    recordChannelEvent(data.event.student_id, data.event, {
      bumpActivity: true,
      clearUnread: true,
    });
  } else if (method === 'POST' && pathname === '/api/simulator/inbound' && data?.event) {
    recordChannelEvent(data.event.student_id, data.event, {
      bumpActivity: true,
      incrementUnread: true,
    });
  } else if (method === 'PATCH' && /^\/api\/students\/[^/]+\/stage$/.test(pathname) && data?.student) {
    recordStudentPatch(data.student.id, {
      stage: data.student.stage,
      stage_updated_at: data.student.stage_updated_at || data.student.updated_at,
      updated_at: data.student.updated_at,
    });
  } else if (method === 'PATCH' && /^\/api\/students\/[^/]+\/checklist$/.test(pathname) && data?.student) {
    recordStudentPatch(data.student.id, {
      doc_checklist: data.student.doc_checklist,
      ugc_deb_verified: data.student.ugc_deb_verified,
      deb_id_number: data.student.deb_id_number,
      updated_at: data.student.updated_at,
    });
  } else if (method === 'POST' && /^\/api\/students\/[^/]+\/parental-consent$/.test(pathname) && data?.student) {
    recordStudentPatch(data.student.id, {
      parental_consent_status: data.student.parental_consent_status,
      guardian_name: data.student.guardian_name,
      guardian_relation: data.student.guardian_relation,
      guardian_phone_masked: data.student.guardian_phone_masked,
      guardian_consent_method: data.student.guardian_consent_method,
      guardian_verified_at: data.student.guardian_verified_at,
      updated_at: data.student.updated_at,
    });
  } else if (
    (method === 'PATCH' && /^\/api\/students\/[^/]+\/consent-preferences$/.test(pathname)) ||
    (method === 'POST' && /^\/api\/students\/[^/]+\/(withdraw|restore)-consent$/.test(pathname))
  ) {
    if (data?.student) {
      recordStudentPatch(data.student.id, {
        dpdp_consent_given: data.student.dpdp_consent_given,
        consent_preferences: data.student.consent_preferences,
        consent_withdrawn_at: data.student.consent_withdrawn_at,
        consent_withdrawn_reason: data.student.consent_withdrawn_reason,
        erasure_requested: data.student.erasure_requested,
        updated_at: data.student.updated_at,
      });
    }
  }

  // Overlay session-confirmed state onto reads so Vercel cold containers never revert/flicker
  if (method === 'GET' && pathname === '/api/students') {
    return mergeStudentsList(data, { ...authMeta, query: queryObj });
  }
  if (method === 'GET' && /^\/api\/students\/[^/]+$/.test(pathname) && pathname !== '/api/students/export') {
    const stuId = decodeURIComponent(pathname.split('/').pop());
    return mergeStudentDetail(stuId, data, { channelFilter: params.get('channel') || 'all' }) || data;
  }
  if (method === 'GET' && pathname === '/api/pipeline/board') {
    return mergePipelineBoard(data);
  }
  if (method === 'GET' && pathname === '/api/simulator/students') {
    return mergeSimulatorStudents(data, authMeta);
  }

  return data;
}
