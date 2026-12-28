import React, { useEffect, useRef } from 'react';
import { Lock, AlertTriangle, ArrowLeft, UserRound } from 'lucide-react';
import { CHANNELS, STAGE_MAP } from '../../lib/constants.js';
import { ChannelEventCard } from './ChannelEventCard.jsx';

function formatDayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function TimelinePane({
  student,
  insights,
  timeline,
  channelFilter,
  onChannelFilterChange,
  onOpenConsentModal,
  onBackToQueue,
  onOpenProfile,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timeline.length, student?.id]);

  if (!student) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-slate-400 bg-[#F1F5F9] dark:bg-[#0B0F19]">
        Select a student from the queue to view their timeline.
      </div>
    );
  }

  const stage = STAGE_MAP[student.stage];
  const isMinorPending = student.is_minor && student.parental_consent_status !== 'verified';
  let lastDay = '';

  return (
    <div className="flex flex-1 flex-col min-h-0 min-w-0 bg-[#F1F5F9] dark:bg-[#0B0F19]">
      <div className="border-b border-slate-200/90 bg-white px-3 sm:px-5 pt-2.5 sm:pt-3 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between gap-2 pb-2.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {onBackToQueue && (
              <button
                type="button"
                onClick={onBackToQueue}
                className="md:hidden shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Leads</span>
              </button>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <h2 className="truncate text-[14px] sm:text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {student.full_name}
              </h2>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
              <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-slate-400">{student.course_interest}</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className={`h-1.5 w-1.5 rounded-full ${stage?.dot || 'bg-slate-400'}`} />
                {stage?.short}
              </span>
              {insights && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 font-mono text-[9.5px] font-bold text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300 tabular-nums">
                  {insights.score}% • {insights.tier}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex pii-protected items-center gap-1 font-mono text-[10px] text-slate-400">
              <Lock className="h-2.5 w-2.5 text-emerald-500" />
              {student.contact_token}
            </span>
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="xl:hidden shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200 transition"
              >
                <UserRound className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden sm:inline">Student Info</span>
                <span className="sm:hidden">Profile</span>
              </button>
            )}
          </div>
        </div>

        {isMinorPending && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Minor (Age {student.age})</strong> — Parental consent required under DPDP Sec. 9 before outreach.
              </span>
            </div>
            <button
              onClick={onOpenConsentModal}
              className="rounded-md bg-amber-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-amber-700 transition"
            >
              Verify consent
            </button>
          </div>
        )}

        <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap no-scrollbar -mx-1 px-1">
          <button
            onClick={() => onChannelFilterChange('all')}
            className={`shrink-0 border-b-2 pb-2 text-[12px] font-medium transition whitespace-nowrap ${
              channelFilter === 'all'
                ? 'border-indigo-600 text-slate-950 font-semibold dark:border-indigo-400 dark:text-white'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            All
          </button>
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => onChannelFilterChange(ch.id)}
              className={`shrink-0 border-b-2 pb-2 text-[12px] font-medium transition whitespace-nowrap ${
                channelFilter === ch.id
                  ? 'border-indigo-600 text-slate-950 font-semibold dark:border-indigo-400 dark:text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin px-3 sm:px-5 py-3 sm:py-4 space-y-3">
        {timeline.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            No {channelFilter === 'all' ? '' : `${channelFilter.replace('_', ' ')} `}events yet.
          </div>
        ) : (
          timeline.map((evt) => {
            const day = formatDayLabel(evt.created_at);
            const showDivider = day !== lastDay;
            lastDay = day;
            return (
              <React.Fragment key={evt.id}>
                {showDivider && (
                  <div className="flex items-center gap-3 py-1.5">
                    <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">{day}</span>
                    <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
                  </div>
                )}
                <ChannelEventCard event={evt} student={student} />
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
