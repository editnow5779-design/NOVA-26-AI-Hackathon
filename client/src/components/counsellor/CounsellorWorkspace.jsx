import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecurityWatermark } from '../layout/SecurityWatermark.jsx';
import { LeadQueuePane } from './LeadQueuePane.jsx';
import { TimelinePane } from './TimelinePane.jsx';
import { OmnichannelComposer } from './OmnichannelComposer.jsx';
import { StudentProfilePane } from './StudentProfilePane.jsx';
import { ParentalConsentModal } from '../shared/ParentalConsentModal.jsx';
import { getSlaMeta } from '../../lib/formatters.js';

export function CounsellorWorkspace() {
  const {
    refreshTick,
    lockout,
    role,
    activeUser,
    simulatedIp,
    deviceId,
    pushToast,
    pendingStudentId,
    setPendingStudentId,
  } = useSecurity();

  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [activeStudent, setActiveStudent] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState('all'); // all | overdue | unread | minor
  const [channelFilter, setChannelFilter] = useState('all');
  const [loadingList, setLoadingList] = useState(true);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState('queue'); // 'queue' | 'thread' on < md
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false); // slide-over sheet on < xl

  const selectedIdRef = useRef(null);
  selectedIdRef.current = selectedId;
  const channelFilterRef = useRef('all');
  channelFilterRef.current = channelFilter;

  const loadQueue = useCallback(async () => {
    if (lockout) return;
    try {
      const params = new URLSearchParams({ limit: '25' });
      if (search.trim()) params.set('q', search.trim());
      const res = await apiRequest(`/api/students?${params.toString()}`);
      const list = res.students || [];
      setStudents(list);
      const currentSelected = selectedIdRef.current;
      if (list.length && (!currentSelected || !list.some((s) => s.id === currentSelected))) {
        setSelectedId(list[0].id);
      }
    } catch {
      // Lockout handled globally
    } finally {
      setLoadingList(false);
    }
  }, [search, lockout]);

  const loadDetail = useCallback(
    async (id) => {
      if (!id || lockout) return;
      try {
        const params = new URLSearchParams();
        if (channelFilter !== 'all') params.set('channel', channelFilter);
        const res = await apiRequest(`/api/students/${id}?${params.toString()}`);
        setActiveStudent(res.student);
        setTimeline(res.timeline || []);
      } catch {
        // handled globally
      }
    },
    [channelFilter, lockout]
  );

  useEffect(() => { loadQueue(); }, [search, refreshTick, loadQueue]);
  useEffect(() => { if (selectedId) loadDetail(selectedId); }, [selectedId, channelFilter, loadDetail]);

  useEffect(() => {
    if (pendingStudentId) {
      setChannelFilter('all');
      setQuickFilter('all');
      setSelectedId(pendingStudentId);
      setMobilePane('thread');
      setPendingStudentId(null);
    }
  }, [pendingStudentId, setPendingStudentId]);

  // Authenticated Real-Time SSE stream with graceful serverless fallback (zero console spam)
  useEffect(() => {
    if (lockout) return;
    let es = null;
    let fallbackTimer = null;
    let closed = false;

    const startFallbackRefresh = () => {
      if (fallbackTimer || closed) return;
      fallbackTimer = setInterval(() => {
        loadQueue();
        if (selectedIdRef.current) {
          loadDetail(selectedIdRef.current);
        }
      }, 15000);
    };

    try {
      const qs = new URLSearchParams({ ip: simulatedIp, deviceId, role, userId: activeUser.userId });
      es = new EventSource(`/api/events/stream?${qs.toString()}`);

      es.addEventListener('connected', (msg) => {
        try {
          const data = JSON.parse(msg.data);
          // Serverless deployments close SSE after handshake; rely cleanly on action refresh + gentle fallback
          if (data?.mode === 'serverless-short') {
            es.close();
            startFallbackRefresh();
          }
        } catch {}
      });

      es.addEventListener('channel_event', (msg) => {
        try {
          const data = JSON.parse(msg.data);
          const evt = data?.event;
          if (!evt) return;
          if (data.studentId === selectedIdRef.current) {
            const cf = channelFilterRef.current;
            if (cf === 'all' || cf === evt.channel) {
              setTimeline((prev) => (prev.some((e) => e.id === evt.id) ? prev : [...prev, evt]));
            }
          }
          loadQueue();
        } catch {}
      });

      es.addEventListener('lead_created', (msg) => {
        try {
          const data = JSON.parse(msg.data);
          pushToast({ type: data.is_minor ? 'warning' : 'info', title: 'New lead assigned', message: `${data.full_name} (${data.course_interest})`, duration: 3600 });
          loadQueue();
        } catch {}
      });

      es.onerror = () => {
        if (es) {
          es.close();
          es = null;
        }
        startFallbackRefresh();
      };
    } catch {
      startFallbackRefresh();
    }

    return () => {
      closed = true;
      if (es) es.close();
      if (fallbackTimer) clearInterval(fallbackTimer);
    };
  }, [lockout, simulatedIp, deviceId, role, activeUser.userId, loadQueue, loadDetail, pushToast]);

  // Live KPI Micro-Bar stats
  const counts = useMemo(() => {
    const active = students.filter((s) => s.stage !== 'enrolled').length;
    const overdue = students.filter((s) => getSlaMeta(s.sla_due_at, s.stage).breached).length;
    const unread = students.filter((s) => Number(s.unread_count) > 0).length;
    const minors = students.filter((s) => s.is_minor && s.parental_consent_status !== 'verified').length;
    return { active, overdue, unread, minors };
  }, [students]);

  const filteredStudents = useMemo(() => {
    if (quickFilter === 'overdue') return students.filter((s) => getSlaMeta(s.sla_due_at, s.stage).breached);
    if (quickFilter === 'unread') return students.filter((s) => Number(s.unread_count) > 0);
    if (quickFilter === 'minor') return students.filter((s) => s.is_minor && s.parental_consent_status !== 'verified');
    return students;
  }, [students, quickFilter]);

  const handleSelectStudent = useCallback(
    (id) => {
      if (id !== selectedId) {
        setChannelFilter('all');
        setSelectedId(id);
      }
      setMobilePane('thread');
    },
    [selectedId]
  );

  const handleEventCreated = (evt) => {
    if (channelFilter === 'all' || channelFilter === evt.channel) {
      setTimeline((prev) => (prev.some((e) => e.id === evt.id) ? prev : [...prev, evt]));
    }
    loadQueue();
  };

  const handleStudentUpdated = (updated) => {
    setActiveStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
  };

  const microStats = [
    { id: 'all', label: role === 'counsellor' ? 'My Active Leads' : 'Team Active Leads', value: counts.active, dot: 'bg-indigo-500' },
    { id: 'overdue', label: 'SLA Overdue', value: counts.overdue, dot: 'bg-red-500' },
    { id: 'unread', label: 'Unread Inbound', value: counts.unread, dot: 'bg-emerald-500' },
    { id: 'minor', label: 'DPDP Minor Locks', value: counts.minors, dot: 'bg-amber-500' },
  ];

  return (
    <div className="relative flex flex-1 flex-col min-h-0 overflow-hidden bg-[#F1F5F9] dark:bg-[#0B0F19]">
      <SecurityWatermark />

      {/* Sleek Clickable KPI Micro-Bar — 2x2 on phones, single row on sm+ */}
      <div className="z-20 grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2 sm:overflow-x-auto no-scrollbar border-b border-slate-200/90 bg-slate-50/90 px-3 sm:px-4 py-2 dark:border-slate-800 dark:bg-[#0E1422]">
        {microStats.map((stat) => {
          const active = quickFilter === stat.id;
          return (
            <button
              key={stat.id}
              type="button"
              onClick={() => setQuickFilter(active && stat.id !== 'all' ? 'all' : stat.id)}
              className={`shrink-0 inline-flex items-center justify-between sm:justify-start gap-2 rounded-lg border px-2.5 sm:px-3 py-1.5 text-[11px] transition ${
                active
                  ? 'border-indigo-300 bg-white font-semibold text-slate-900 shadow-hairline dark:border-indigo-500/60 dark:bg-[#182132] dark:text-white'
                  : 'border-slate-200/60 sm:border-transparent bg-white/50 sm:bg-transparent text-slate-600 hover:bg-white/80 hover:border-slate-200 dark:border-slate-800/80 dark:sm:border-transparent dark:bg-[#111827]/40 dark:sm:bg-transparent dark:text-slate-400 dark:hover:bg-[#182132]/60 dark:hover:border-slate-800'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stat.dot}`} />
                <span className="truncate">{stat.label}</span>
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {stat.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Responsive 3-Pane Workspace:
          < md: Queue OR Thread (with ← Leads & Profile sheet)
          md to < xl: Queue + Thread (with Profile slide-over drawer)
          xl+: Full 3-pane side-by-side */}
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        <LeadQueuePane
          students={filteredStudents}
          totalLoaded={students.length}
          selectedId={selectedId}
          onSelect={handleSelectStudent}
          search={search}
          onSearchChange={setSearch}
          role={role}
          loading={loadingList}
          quickFilter={quickFilter}
          onClearFilter={() => setQuickFilter('all')}
          className={mobilePane === 'queue' ? 'flex w-full md:flex md:w-64 lg:w-72' : 'hidden md:flex md:w-64 lg:w-72'}
        />

        <main className={`${mobilePane === 'thread' ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 min-h-0`}>
          <TimelinePane
            student={activeStudent}
            timeline={timeline}
            channelFilter={channelFilter}
            onChannelFilterChange={setChannelFilter}
            onOpenConsentModal={() => setConsentModalOpen(true)}
            onBackToQueue={() => setMobilePane('queue')}
            onOpenProfile={() => setProfileDrawerOpen(true)}
          />
          <OmnichannelComposer
            student={activeStudent}
            onEventCreated={handleEventCreated}
            onOpenConsentModal={() => setConsentModalOpen(true)}
          />
        </main>

        <StudentProfilePane
          student={activeStudent}
          onStudentUpdated={handleStudentUpdated}
          onOpenConsentModal={() => setConsentModalOpen(true)}
          drawerOpen={profileDrawerOpen}
          onCloseDrawer={() => setProfileDrawerOpen(false)}
        />
      </div>

      {consentModalOpen && activeStudent && (
        <ParentalConsentModal
          student={activeStudent}
          onClose={() => setConsentModalOpen(false)}
          onVerified={(updated) => handleStudentUpdated(updated)}
        />
      )}
    </div>
  );
}
