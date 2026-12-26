import React, { useEffect, useRef } from 'react';
import { ShieldAlert, Lock } from 'lucide-react';
import { CHANNELS, STAGE_MAP } from '../../lib/constants.js';
import { ChannelEventCard } from './ChannelEventCard.jsx';

export function TimelinePane({ student, timeline, channelFilter, onChannelFilterChange, onOpenConsentModal }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timeline.length, student?.id]);

  if (!student) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
        Select a student lead from the queue to open their unified 7-channel timeline.
      </div>
    );
  }

  const stage = STAGE_MAP[student.stage];
  const isMinorPending = student.is_minor && student.parental_consent_status !== 'verified';

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {/* Timeline Top Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="truncate text-sm font-bold text-slate-900">{student.full_name}</h2>
            <span className="rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              {student.course_interest}
            </span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stage?.color}`}>
              {stage?.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
            <Lock className="h-3 w-3 text-emerald-600" />
            <span className="pii-protected">{student.contact_token}</span>
          </div>
        </div>

        {/* Minor Guard Alert Banner */}
        {isMinorPending && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Minor — Parental Consent Required (Age {student.age}).</strong>{' '}
                Outbound outreach is locked by DPDP Act Sec 9 until verified.
              </span>
            </div>
            <button
              onClick={onOpenConsentModal}
              className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 transition"
            >
              Verify Parental Consent
            </button>
          </div>
        )}

        {/* Channel Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scroll-thin">
          <button
            onClick={() => onChannelFilterChange('all')}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              channelFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Channels
          </button>
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => onChannelFilterChange(ch.id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                channelFilter === ch.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Unified Chronological Timeline */}
      <div className="flex-1 overflow-y-auto scroll-thin bg-[#F8FAFC] px-4 py-4 space-y-3">
        {timeline.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            No {channelFilter === 'all' ? '' : `${channelFilter} `}events yet for this student.
          </div>
        ) : (
          timeline.map((evt) => <ChannelEventCard key={evt.id} event={evt} student={student} />)
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
