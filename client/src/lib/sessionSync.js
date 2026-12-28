const SYNC_KEY = 'educrm_session_sync_v1';

const STAGES = [
  'new_inquiry',
  'counselling_call',
  'ugc_deb_shortlisted',
  'portal_applied_deb_id',
  'enrolled',
];

const EMPTY_STATE = () => ({
  createdStudents: {},
  studentPatches: {},
  eventsByStudent: {},
  kanbanOrder: {},
});

export function isLocalhostRuntime() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export function loadSyncState() {
  if (typeof sessionStorage === 'undefined') return EMPTY_STATE();
  try {
    const raw = sessionStorage.getItem(SYNC_KEY);
    if (!raw) return EMPTY_STATE();
    const parsed = JSON.parse(raw);
    return {
      createdStudents: parsed?.createdStudents || {},
      studentPatches: parsed?.studentPatches || {},
      eventsByStudent: parsed?.eventsByStudent || {},
      kanbanOrder: parsed?.kanbanOrder || {},
    };
  } catch {
    return EMPTY_STATE();
  }
}

function saveSyncState(state) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SYNC_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSyncState() {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(SYNC_KEY);
  } catch {}
}

function activityTime(student) {
  return new Date(
    student?.last_activity_at || student?.last_contacted_at || student?.updated_at || student?.created_at || 0
  ).getTime();
}

function applyPatchToStudent(student, patch, extraEvents = []) {
  if (!student) return student;
  const mergedChecklist =
    patch?.doc_checklist || student.doc_checklist
      ? { ...(student.doc_checklist || {}), ...(patch?.doc_checklist || {}) }
      : {};
  const merged = {
    ...student,
    ...(patch || {}),
    doc_checklist: mergedChecklist,
  };
  if (extraEvents.length > 0) {
    const latestEvtTime = extraEvents.reduce((max, e) => {
      const t = new Date(e.created_at || 0).getTime();
      return t > max ? t : max;
    }, activityTime(merged));
    if (latestEvtTime > activityTime(merged)) {
      const iso = new Date(latestEvtTime).toISOString();
      merged.last_activity_at = iso;
      merged.last_contacted_at = iso;
    }
    merged.event_count = Math.max(Number(merged.event_count || 0), extraEvents.length);
  }
  if (!merged.last_activity_at) {
    merged.last_activity_at = merged.last_contacted_at || merged.updated_at || merged.created_at;
  }
  if (!merged.stage_updated_at) {
    merged.stage_updated_at = merged.updated_at || merged.created_at;
  }
  return merged;
}

export function recordCreatedStudent(student, initialEvent = null) {
  if (!student?.id) return;
  const state = loadSyncState();
  const nowIso = new Date().toISOString();
  const normalized = {
    ...student,
    last_activity_at: student.last_activity_at || student.last_contacted_at || nowIso,
    last_contacted_at: student.last_contacted_at || nowIso,
    stage_updated_at: student.stage_updated_at || nowIso,
    created_at: student.created_at || nowIso,
    updated_at: student.updated_at || nowIso,
  };
  state.createdStudents[student.id] = normalized;
  if (initialEvent?.id) {
    const existing = state.eventsByStudent[student.id] || [];
    if (!existing.some((e) => e.id === initialEvent.id)) {
      state.eventsByStudent[student.id] = [...existing, initialEvent];
    }
  }
  // Place newly created lead at the top of its Kanban stage column
  const st = normalized.stage || 'new_inquiry';
  const prevOrder = state.kanbanOrder[st] || [];
  state.kanbanOrder[st] = [student.id, ...prevOrder.filter((id) => id !== student.id)];
  saveSyncState(state);
}

export function recordStudentPatch(studentId, patch) {
  if (!studentId || !patch) return;
  const state = loadSyncState();
  const prev = state.studentPatches[studentId] || {};
  const mergedChecklist =
    patch.doc_checklist || prev.doc_checklist
      ? { ...(prev.doc_checklist || {}), ...(patch.doc_checklist || {}) }
      : undefined;
  const next = {
    ...prev,
    ...patch,
    ...(mergedChecklist ? { doc_checklist: mergedChecklist } : {}),
  };
  state.studentPatches[studentId] = next;
  if (state.createdStudents[studentId]) {
    state.createdStudents[studentId] = applyPatchToStudent(state.createdStudents[studentId], next);
  }
  saveSyncState(state);
}

export function recordChannelEvent(
  studentId,
  event,
  { bumpActivity = true, incrementUnread = false, clearUnread = false } = {}
) {
  if (!studentId || !event) return;
  const state = loadSyncState();
  const existing = state.eventsByStudent[studentId] || [];
  if (!existing.some((e) => e.id === event.id)) {
    state.eventsByStudent[studentId] = [...existing, event];
  }

  const prevPatch = state.studentPatches[studentId] || {};
  const iso = event.created_at || new Date().toISOString();
  const nextPatch = { ...prevPatch };
  if (bumpActivity) {
    nextPatch.last_activity_at = iso;
    nextPatch.last_contacted_at = iso;
    nextPatch.updated_at = iso;
  }
  if (clearUnread) {
    nextPatch.unread_count = 0;
  } else if (incrementUnread) {
    const baseUnread = Number(
      prevPatch.unread_count ?? state.createdStudents[studentId]?.unread_count ?? 0
    );
    nextPatch.unread_count = baseUnread + 1;
  }
  state.studentPatches[studentId] = nextPatch;
  if (state.createdStudents[studentId]) {
    state.createdStudents[studentId] = applyPatchToStudent(
      state.createdStudents[studentId],
      nextPatch,
      state.eventsByStudent[studentId]
    );
  }
  saveSyncState(state);
}

export function recordKanbanOrder(stageOrderMap) {
  const state = loadSyncState();
  state.kanbanOrder = { ...state.kanbanOrder, ...stageOrderMap };
  saveSyncState(state);
}

export function recordKanbanMove(studentId, nextStage, targetIndex = 0, columnsSnapshot = null) {
  const state = loadSyncState();
  const nowIso = new Date().toISOString();

  // Persist stage patch
  const prevPatch = state.studentPatches[studentId] || {};
  state.studentPatches[studentId] = {
    ...prevPatch,
    stage: nextStage,
    stage_updated_at: nowIso,
    updated_at: nowIso,
  };
  if (state.createdStudents[studentId]) {
    state.createdStudents[studentId] = applyPatchToStudent(
      state.createdStudents[studentId],
      state.studentPatches[studentId]
    );
  }

  // Persist exact order across affected columns
  const order = { ...state.kanbanOrder };
  for (const st of STAGES) {
    const baseIds = columnsSnapshot?.[st]
      ? columnsSnapshot[st].map((s) => (typeof s === 'string' ? s : s.id))
      : order[st] || [];
    const filtered = baseIds.filter((id) => id !== studentId);
    if (st === nextStage) {
      const clampedIdx = Math.max(0, Math.min(targetIndex, filtered.length));
      filtered.splice(clampedIdx, 0, studentId);
    }
    order[st] = filtered;
  }
  state.kanbanOrder = order;
  saveSyncState(state);
}

export function hasCreatedStudent(id) {
  const state = loadSyncState();
  return Boolean(
    state.createdStudents[id] ||
      Object.values(state.createdStudents).find((s) => s.contact_token === id)
  );
}

export function getCreatedStudent(id) {
  const state = loadSyncState();
  return (
    state.createdStudents[id] ||
    Object.values(state.createdStudents).find((s) => s.contact_token === id) ||
    null
  );
}

export function mergeStudentsList(serverData, { role, userId, query = {} } = {}) {
  const state = loadSyncState();
  const map = new Map();

  for (const s of serverData?.students || []) {
    const patched = applyPatchToStudent(s, state.studentPatches[s.id], state.eventsByStudent[s.id] || []);
    map.set(s.id, patched);
  }

  for (const [id, stu] of Object.entries(state.createdStudents)) {
    if (!map.has(id)) {
      map.set(id, applyPatchToStudent(stu, state.studentPatches[id], state.eventsByStudent[id] || []));
    }
  }

  let list = Array.from(map.values());

  // Enforce strict RBAC on client overlay as well
  if (role === 'counsellor' && userId) {
    list = list.filter((s) => s.assigned_counsellor_id === userId);
  }

  if (query.stage) {
    list = list.filter((s) => s.stage === query.stage);
  }
  if (query.language === 'EN' || query.language === 'HI') {
    list = list.filter((s) => s.language === query.language);
  }
  if (query.minor === 'true') {
    list = list.filter((s) => s.is_minor);
  }
  if (query.q) {
    const q = query.q.toLowerCase();
    list = list.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.course_interest?.toLowerCase().includes(q) ||
        s.contact_token?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.source?.toLowerCase().includes(q)
    );
  }

  // WhatsApp-style default ordering: most recent activity first
  list.sort((a, b) => activityTime(b) - activityTime(a));

  const reqLimit = Number(query.limit || 0);
  const maxCap = role === 'counsellor' ? 25 : 200;
  const effectiveLimit = reqLimit > 0 ? Math.min(reqLimit, maxCap) : maxCap;

  return {
    ...serverData,
    students: list.slice(0, effectiveLimit),
    meta: {
      ...(serverData?.meta || {}),
      total: list.length,
      returned: Math.min(list.length, effectiveLimit),
      limitCapEnforced: maxCap,
    },
  };
}

export function mergeStudentDetail(id, serverResponse, { channelFilter = 'all' } = {}) {
  const state = loadSyncState();
  const baseStudent = serverResponse?.student || getCreatedStudent(id);
  if (!baseStudent) return null;

  const extraEvents = state.eventsByStudent[baseStudent.id] || [];
  const mergedStudent = applyPatchToStudent(
    baseStudent,
    state.studentPatches[baseStudent.id],
    extraEvents
  );

  const eventMap = new Map();
  for (const e of serverResponse?.timeline || []) {
    eventMap.set(e.id, e);
  }
  for (const e of extraEvents) {
    if (!eventMap.has(e.id)) {
      eventMap.set(e.id, e);
    }
  }

  let timeline = Array.from(eventMap.values()).sort(
    (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
  );

  if (channelFilter && channelFilter !== 'all') {
    timeline = timeline.filter((e) => e.channel === channelFilter);
  }

  return {
    student: mergedStudent,
    timeline,
  };
}

export function mergePipelineBoard(serverBoard) {
  const state = loadSyncState();
  const allMap = new Map();

  for (const st of STAGES) {
    for (const s of serverBoard?.columns?.[st] || []) {
      const patched = applyPatchToStudent(s, state.studentPatches[s.id], state.eventsByStudent[s.id] || []);
      allMap.set(s.id, patched);
    }
  }
  for (const [id, stu] of Object.entries(state.createdStudents)) {
    if (!allMap.has(id)) {
      allMap.set(id, applyPatchToStudent(stu, state.studentPatches[id], state.eventsByStudent[id] || []));
    }
  }

  const columns = {};
  for (const st of STAGES) columns[st] = [];

  for (const stu of allMap.values()) {
    const targetStage = STAGES.includes(stu.stage) ? stu.stage : 'new_inquiry';
    columns[targetStage].push(stu);
  }

  // Apply custom session Kanban ordering when present
  for (const st of STAGES) {
    const order = state.kanbanOrder[st] || [];
    if (order.length > 0) {
      const rank = new Map(order.map((id, idx) => [id, idx]));
      columns[st].sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
        const rb = rank.has(b.id) ? rank.get(b.id) : Number.MAX_SAFE_INTEGER;
        if (ra !== rb) return ra - rb;
        return activityTime(b) - activityTime(a);
      });
    } else {
      columns[st].sort((a, b) => activityTime(b) - activityTime(a));
    }
  }

  const nowMs = Date.now();
  const slaBreaches = Array.from(allMap.values()).filter(
    (s) => s.stage !== 'enrolled' && s.sla_due_at && new Date(s.sla_due_at).getTime() < nowMs
  );

  return {
    columns,
    slaBreaches,
    totalLeads: allMap.size,
  };
}

export function mergeSimulatorStudents(serverData, { role, userId } = {}) {
  const state = loadSyncState();
  const map = new Map();
  for (const s of serverData?.students || []) {
    map.set(s.id, applyPatchToStudent(s, state.studentPatches[s.id]));
  }
  for (const [id, stu] of Object.entries(state.createdStudents)) {
    if (!map.has(id)) {
      map.set(id, applyPatchToStudent(stu, state.studentPatches[id]));
    }
  }
  let list = Array.from(map.values());
  if (role === 'counsellor' && userId) {
    list = list.filter(
      (s) => !s.assigned_counsellor_id || s.assigned_counsellor_id === userId
    );
  }
  list.sort((a, b) => activityTime(b) - activityTime(a));
  return { students: list };
}
