import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecurityWatermark } from '../layout/SecurityWatermark.jsx';
import { LeadQueuePane } from './LeadQueuePane.jsx';
import { TimelinePane } from './TimelinePane.jsx';
import { OmnichannelComposer } from './OmnichannelComposer.jsx';
import { StudentProfilePane } from './StudentProfilePane.jsx';
import { ParentalConsentModal } from '../shared/ParentalConsentModal.jsx';

export function CounsellorWorkspace() {
  const { refreshTick, lockout, role, activeUser, simulatedIp, deviceId, pushToast } = useSecurity();
  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [activeStudent, setActiveStudent] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [loadingList, setLoadingList] = useState(true);
  const [consentModalOpen, setConsentModalOpen] = useState(false);

  // Refs avoid unnecessary queue refetches when clicking between students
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

  useEffect(() => {
    loadQueue();
  }, [search, refreshTick, loadQueue]);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    }
  }, [selectedId, channelFilter, loadDetail]);

  // Authenticated Real-Time SSE stream replacing 3s polling
  useEffect(() => {
    if (lockout) return;
    const qs = new URLSearchParams({
      ip: simulatedIp,
      deviceId,
      role,
      userId: activeUser.userId,
    });
    const es = new EventSource(`/api/events/stream?${qs.toString()}`);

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
      } catch {
        // ignore malformed event
      }
    });

    es.addEventListener('lead_created', (msg) => {
      try {
        const data = JSON.parse(msg.data);
        pushToast({
          type: data.is_minor ? 'warning' : 'info',
          title: 'New Lead Assigned Live',
          message: `${data.full_name} (${data.course_interest})${data.is_minor ? ' — Minor Consent Req.' : ''}`,
          duration: 4000,
        });
        loadQueue();
      } catch {
        // ignore
      }
    });

    return () => {
      es.close();
    };
  }, [lockout, simulatedIp, deviceId, role, activeUser.userId, loadQueue, pushToast]);

  const handleSelectStudent = useCallback(
    (id) => {
      if (id !== selectedId) {
        setChannelFilter('all');
        setSelectedId(id);
      }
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

  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden bg-[#F8FAFC]">
      <SecurityWatermark />

      <LeadQueuePane
        students={students}
        selectedId={selectedId}
        onSelect={handleSelectStudent}
        search={search}
        onSearchChange={setSearch}
        role={role}
        loading={loadingList}
      />

      <main className="flex flex-1 flex-col min-w-0 min-h-0">
        <TimelinePane
          student={activeStudent}
          timeline={timeline}
          channelFilter={channelFilter}
          onChannelFilterChange={setChannelFilter}
          onOpenConsentModal={() => setConsentModalOpen(true)}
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
      />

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
