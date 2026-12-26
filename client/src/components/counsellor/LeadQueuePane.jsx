import React from 'react';
import { Search, ShieldAlert, Clock, MessageSquare, Lock } from 'lucide-react';
import { getSlaMeta, getInitials } from '../../lib/formatters.js';
import { STAGE_MAP } from '../../lib/constants.js';

export function LeadQueuePane({
  students,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  role,
  loading,
}) {
  const isCounsellor = role === 'counsellor';
  return (
    <section className="flex w-72 xl:w-80 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Search + Scope */}
      <div className="p-3 border-b border-slate-200 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, course, city, token..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        <div className="flex items-center justify-between text-[11px]">
          {isCounsellor ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              <Lock className="h-2.5 w-2.5" /> My Queue Only (RBAC)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              Supervisor Queue (≤25)
            </span>
          )}
          <span className="font-mono text-[10px] text-slate-400">SLA Sorted • {students.length}</span>
        </div>
      </div>

      {/* Lead List */}
      <div className="flex-1 overflow-y-auto scroll-thin divide-y divide-slate-100">
        {loading && students.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">Loading encrypted queue...</div>
        ) : students.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">No leads match your filter.</div>
        ) : (
          students.map((stu) => {
            const active = stu.id === selectedId;
            const sla = getSlaMeta(stu.sla_due_at, stu.stage);
            const stage = STAGE_MAP[stu.stage];
            const isMinorPending = stu.is_minor && stu.parental_consent_status !== 'verified';

            return (
              <button
                key={stu.id}
                onClick={() => onSelect(stu.id)}
                className={`relative flex w-full flex-col gap-1.5 px-3.5 py-3 text-left transition ${
                  active
                    ? 'bg-indigo-50/80 border-l-[3px] border-l-indigo-600'
                    : 'hover:bg-slate-50 border-l-[3px] border-l-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        isMinorPending
                          ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                          : active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {getInitials(stu.full_name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-slate-900">{stu.full_name}</span>
                        {stu.unread_count > 0 && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600" title="Unread inbound message" />
                        )}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {stu.city} • {stu.source}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold tabular-nums ${sla.cls}`}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {sla.label}
                  </span>
                </div>

                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-1">
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100">
                    {stu.course_interest}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {stu.language}
                  </span>
                  {isMinorPending && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                      <ShieldAlert className="h-2.5 w-2.5" /> Minor ({stu.age})
                    </span>
                  )}
                  {stu.is_minor && stu.parental_consent_status === 'verified' && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      Consent ✓
                    </span>
                  )}
                </div>

                {/* Stage + Event Count */}
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className={`h-1.5 w-1.5 rounded-full ${stage?.dot || 'bg-slate-400'}`} />
                    {stage?.short || stu.stage}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <MessageSquare className="h-2.5 w-2.5" />
                    {stu.event_count || 0}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
