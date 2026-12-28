import React, { useState } from 'react';
import { Search, Lock, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { getSlaMeta, getInitials, formatQueueTimestamp } from '../../lib/formatters.js';
import { COURSES } from '../../lib/constants.js';

const SORT_MODES = [
  { id: 'latest', label: 'Latest (WhatsApp)' },
  { id: 'sla', label: 'SLA Urgent' },
  { id: 'newest', label: 'Newest Joined' },
];

const INTENT_PRESETS = [
  { id: 'fresh', label: 'Fresh Inquiries' },
  { id: 'hot', label: 'Hot / DEB-ID Ready' },
  { id: 'needs_reply', label: 'Needs Reply' },
  { id: 'minor', label: 'Minor Guard (<18)' },
  { id: 'ugc', label: 'UGC Verified' },
];

function getSlaDotColor(sla) {
  if (sla.breached) return 'bg-red-500';
  if (sla.urgent) return 'bg-amber-500';
  return 'bg-slate-300 dark:bg-slate-600';
}

function isRecentlyCreated(iso) {
  if (!iso) return false;
  return Date.now() - new Date(iso).getTime() < 10 * 60 * 1000;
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
  quickFilter = 'all',
  sortMode = 'latest',
  onSortModeChange,
  intentPreset = 'all',
  onIntentPresetChange,
  programFilter = 'all',
  onProgramFilterChange,
  langFilter = 'all',
  onLangFilterChange,
  onClearFilter,
  className = 'flex w-full md:w-64 lg:w-72',
}) {
  const isCounsellor = role === 'counsellor';
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    (quickFilter !== 'all' ? 1 : 0) +
    (intentPreset !== 'all' ? 1 : 0) +
    (programFilter !== 'all' ? 1 : 0) +
    (langFilter !== 'all' ? 1 : 0) +
    (sortMode !== 'latest' ? 1 : 0);

  return (
    <section
      className={`${className} shrink-0 flex-col border-r border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827] min-h-0`}
    >
      <div className="px-3 py-2.5 border-b border-slate-200/90 dark:border-slate-800 space-y-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter leads..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 transition"
          />
        </div>

        {/* Queue Header Row */}
        <div className="flex items-center justify-between px-0.5 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 font-medium">
            {isCounsellor && <Lock className="h-2.5 w-2.5 text-slate-400" />}
            {isCounsellor ? 'My Queue' : 'Supervisor Queue'}
          </span>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 font-semibold">
            {activeFilterCount > 0 ? `${students.length}/${totalLoaded}` : students.length}
          </span>
        </div>

        {/* Sleek Filters & Sort Toggle Bar */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`flex-1 inline-flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
              filtersOpen || activeFilterCount > 0
                ? 'border-indigo-200 bg-indigo-50/70 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-slate-200/90 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3" />
              <span>Filters & Sort</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 font-mono text-[9px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearFilter}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300 dark:hover:bg-slate-800 transition"
            >
              Clear
            </button>
          )}
        </div>

        {/* Collapsible Creative Smart Filters Panel */}
        {filtersOpen && (
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-2.5 space-y-2.5 dark:border-slate-700/80 dark:bg-[#182132]">
            {/* Sort Mode Pills */}
            <div className="space-y-1">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                Sort Order
              </div>
              <div className="flex flex-wrap gap-1">
                {SORT_MODES.map((m) => {
                  const active = sortMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSortModeChange?.(m.id)}
                      className={`rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smart Intent Presets */}
            <div className="space-y-1">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                Smart Intent
              </div>
              <div className="flex flex-wrap gap-1">
                {INTENT_PRESETS.map((p) => {
                  const active =
                    intentPreset === p.id ||
                    (p.id === 'fresh' && quickFilter === 'new_inquiry');
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onIntentPresetChange?.(active ? 'all' : p.id)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-500/70 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Facet Dropdowns */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <select
                aria-label="Filter by program"
                value={programFilter}
                onChange={(e) => onProgramFilterChange?.(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
              >
                <option value="all">All Programs</option>
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by language"
                value={langFilter}
                onChange={(e) => onLangFilterChange?.(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
              >
                <option value="all">All Lang</option>
                <option value="EN">English (EN)</option>
                <option value="HI">Hindi (HI)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* WhatsApp-Style Lead List */}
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
          <div className="p-8 text-center text-xs text-slate-400">
            <div>No leads match these filters.</div>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={onClearFilter}
                className="mt-2 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          students.map((stu) => {
            const active = stu.id === selectedId;
            const sla = getSlaMeta(stu.sla_due_at, stu.stage);
            const isMinorPending = stu.is_minor && stu.parental_consent_status !== 'verified';
            const isNewBadge = stu.stage === 'new_inquiry' || isRecentlyCreated(stu.created_at);
            const unreadCount = Number(stu.unread_count || 0);
            const tsLabel = formatQueueTimestamp(
              stu.last_activity_at || stu.last_contacted_at || stu.updated_at || stu.created_at
            );

            return (
              <button
                key={stu.id}
                onClick={() => onSelect(stu.id)}
                className={`relative flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition ${
                  active
                    ? 'bg-indigo-50/75 dark:bg-indigo-500/15'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-indigo-600 dark:bg-indigo-400" />
                )}

                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-[#182132] dark:text-slate-200 dark:ring-slate-700">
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
                          active || unreadCount > 0
                            ? 'font-semibold text-slate-950 dark:text-white'
                            : 'font-medium text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {stu.full_name}
                      </span>
                      {isNewBadge && (
                        <span className="shrink-0 rounded bg-emerald-100 px-1 py-px text-[8px] font-bold uppercase tracking-wide text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          NEW
                        </span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-mono text-[9px] tabular-nums ${
                        unreadCount > 0
                          ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {tsLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {stu.course_interest} • {stu.language}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        title={sla.label}
                        className={`h-1.5 w-1.5 rounded-full ${getSlaDotColor(sla)}`}
                      />
                      {unreadCount > 0 ? (
                        <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                          {unreadCount}
                        </span>
                      ) : isMinorPending ? (
                        <span className="font-mono text-[9px] text-amber-600 dark:text-amber-400 tabular-nums">
                          {stu.age}y
                        </span>
                      ) : null}
                    </div>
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
