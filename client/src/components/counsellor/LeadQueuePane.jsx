import React from 'react';
import { Search, Lock } from 'lucide-react';
import { getSlaMeta, getInitials } from '../../lib/formatters.js';

function getSlaDotColor(sla) {
  if (sla.breached) return 'bg-red-500';
  if (sla.urgent) return 'bg-amber-500';
  return 'bg-slate-300 dark:bg-slate-600';
}

export function LeadQueuePane({
  students,
  totalLoaded,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  role,
  loading,
  quickFilter,
  onClearFilter,
  className = 'flex w-full md:w-64 lg:w-72',
}) {
  const isCounsellor = role === 'counsellor';

  return (
    <section className={`${className} shrink-0 flex-col border-r border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827] min-h-0`}>
      <div className="px-3 py-3 border-b border-slate-200/90 dark:border-slate-800 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter leads..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 transition"
          />
        </div>
        <div className="flex items-center justify-between px-0.5 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 font-medium">
            <Lock className="h-2.5 w-2.5 text-slate-400" />
            {isCounsellor ? 'My Queue (RBAC)' : 'Supervisor Queue (≤25)'}
          </span>
          {quickFilter !== 'all' ? (
            <button
              onClick={onClearFilter}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Reset ({students.length}/{totalLoaded})
            </button>
          ) : (
            <span className="font-mono tabular-nums text-slate-400">{students.length}</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin divide-y divide-slate-100 dark:divide-slate-800/80">
        {loading && students.length === 0 ? (
          <div className="p-3 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-2.5 px-1 py-1.5">
                <div className="h-8 w-8 rounded-full skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-2.5 w-1/2 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No leads match this filter.</div>
        ) : (
          students.map((stu) => {
            const active = stu.id === selectedId;
            const sla = getSlaMeta(stu.sla_due_at, stu.stage);
            const isMinorPending = stu.is_minor && stu.parental_consent_status !== 'verified';

            return (
              <button
                key={stu.id}
                onClick={() => onSelect(stu.id)}
                className={`relative flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'bg-indigo-50/75 dark:bg-indigo-500/15'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-indigo-600 dark:bg-indigo-400" />
                )}

                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-[#182132] dark:text-slate-200 dark:ring-slate-700">
                  {getInitials(stu.full_name)}
                  {isMinorPending && (
                    <span
                      title={`Under-18 Minor (${stu.age}) — Parental consent required`}
                      className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#111827]"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`truncate text-[13px] ${
                          active
                            ? 'font-semibold text-slate-950 dark:text-white'
                            : 'font-medium text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {stu.full_name}
                      </span>
                      {stu.unread_count > 0 && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      )}
                    </div>
                    <span title={sla.label} className={`h-1.5 w-1.5 shrink-0 rounded-full ${getSlaDotColor(sla)}`} />
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{stu.course_interest} • {stu.language}</span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-400">
                      {isMinorPending ? `Age ${stu.age}` : sla.breached ? sla.label.replace('SLA ', '') : stu.event_count || 0}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
