import React from 'react';
import { Lock, Smartphone, Search, Menu, Compass } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecuritySimulatorPill } from './SecuritySimulatorBar.jsx';
import { isLocalhostRuntime } from '../../lib/sessionSync.js';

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

export function Header({ onOpenMobileNav }) {
  const {
    role,
    activeView,
    setStudentDrawerOpen,
    attemptBlockedExport,
    setCommandPaletteOpen,
    demoTourOpen,
    setDemoTourOpen,
  } = useSecurity();
  const info =
    role === 'team_lead' && activeView === 'counsellor'
      ? {
          title: 'Team Desk (All Leads)',
          subtitle: 'Supervisor oversight across every counsellor queue (≤25 cap)',
        }
      : HEADER_INFO[activeView] || HEADER_INFO.counsellor;

  return (
    <header className="dpdp-print-hide flex h-14 shrink-0 items-center justify-between gap-1.5 sm:gap-2.5 border-b border-slate-200/90 bg-white px-2.5 sm:px-4 dark:border-slate-800 dark:bg-[#111827] min-w-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300 dark:hover:bg-slate-800 transition"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="truncate text-[13px] sm:text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {info.title}
            </h1>
            <span className="hidden xl:inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {isLocalhostRuntime() ? 'Live SSE' : 'Live Sync'}
            </span>
          </div>
          <p className="hidden md:block truncate text-[11px] text-slate-500 dark:text-slate-400">
            {info.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        {/* Global Cmd+K Trigger — icon-only on narrow phones */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open command palette"
          className="shrink-0 inline-flex h-8 sm:h-auto items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50 px-2 sm:py-1.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
          <span className="hidden lg:inline text-[11px]">Search...</span>
          <kbd className="hidden sm:inline rounded border border-slate-200 bg-white px-1 py-px font-mono text-[9px] text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Inline Floating Security Simulator Pill */}
        <SecuritySimulatorPill />

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />

        {/* Interactive Judge Tour */}
        <button
          type="button"
          onClick={() => setDemoTourOpen(!demoTourOpen)}
          title="Open 7-Step Interactive Demo Tour"
          aria-label="Open Demo Tour"
          className={`hidden md:inline-flex shrink-0 h-8 sm:h-auto items-center justify-center gap-1 rounded-lg border px-2 sm:py-1.5 text-[11px] font-semibold transition whitespace-nowrap ${
            demoTourOpen
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
              : 'border-slate-200/90 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Compass className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden xl:inline">Tour</span>
        </button>

        {/* Unmistakable Export Leads DLP Trap */}
        <button
          type="button"
          onClick={attemptBlockedExport}
          title="Test Anti-Exfiltration Control (Triggers HTTP 403 BLOCKED_EXPORT Modal)"
          aria-label="Export leads (blocked by policy)"
          className="shrink-0 inline-flex h-8 sm:h-auto items-center justify-center gap-1 rounded-lg border border-red-200/90 bg-red-50/70 px-2 lg:px-2.5 sm:py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/60 transition whitespace-nowrap"
        >
          <Lock className="h-3.5 w-3.5 sm:h-3 sm:w-3" strokeWidth={2} />
          <span className="hidden lg:inline">Export</span>
        </button>

        {/* Student Simulator */}
        <button
          type="button"
          onClick={() => setStudentDrawerOpen(true)}
          aria-label="Open Student Simulator"
          className="shrink-0 inline-flex h-8 sm:h-auto items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-2 sm:px-2.5 sm:py-1.5 text-[11px] font-semibold text-white shadow-sm hover:bg-indigo-700 transition whitespace-nowrap"
        >
          <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Simulator</span>
        </button>
      </div>
    </header>
  );
}
