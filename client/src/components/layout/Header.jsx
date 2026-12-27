import React from 'react';
import { Lock, Smartphone, Search } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecuritySimulatorPill } from './SecuritySimulatorBar.jsx';

const HEADER_INFO = {
  counsellor: {
    title: 'Admission Counselling Desk',
    subtitle: 'Unified 7-channel timeline • Zero raw PII exposed',
  },
  team_lead: {
    title: 'Pipeline & Allocation',
    subtitle: '5-stage Kanban, auto-routing & SLA alerts',
  },
  manager_dpo: {
    title: 'Manager / DPO Control Tower',
    subtitle: 'Device registry, hash-chained audit & unit economics',
  },
};

export function Header() {
  const { role, activeView, setStudentDrawerOpen, attemptBlockedExport, setCommandPaletteOpen } = useSecurity();
  const info =
    role === 'team_lead' && activeView === 'counsellor'
      ? {
          title: 'Team Desk (All Leads)',
          subtitle: 'Supervisor oversight across every counsellor queue (≤25 cap)',
        }
      : HEADER_INFO[activeView] || HEADER_INFO.counsellor;

  return (
    <header className="dpdp-print-hide flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/90 bg-white px-4 dark:border-slate-800 dark:bg-[#111827]">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {info.title}
          </h1>
          <span className="hidden xl:inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live SSE
          </span>
        </div>
        <p className="hidden md:block truncate text-[11px] text-slate-500 dark:text-slate-400">
          {info.subtitle}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {/* Global Cmd+K Trigger */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50 px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
          <span className="hidden lg:inline text-[11px]">Search...</span>
          <kbd className="rounded border border-slate-200 bg-white px-1 py-px font-mono text-[9px] text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Inline Floating Security Simulator Pill */}
        <SecuritySimulatorPill />

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />

        {/* Unmistakable Export Leads DLP Trap */}
        <button
          type="button"
          onClick={attemptBlockedExport}
          title="Test Anti-Exfiltration Control (Triggers HTTP 403 BLOCKED_EXPORT Modal)"
          className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-red-200/90 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/60 transition whitespace-nowrap"
        >
          <Lock className="h-3 w-3" strokeWidth={2} />
          <span className="hidden lg:inline">Export</span>
        </button>

        {/* Student Simulator */}
        <button
          type="button"
          onClick={() => setStudentDrawerOpen(true)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:bg-indigo-700 transition whitespace-nowrap"
        >
          <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Simulator</span>
        </button>
      </div>
    </header>
  );
}
