import React from 'react';
import { Download, Smartphone, ShieldCheck, Radio } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';

const HEADER_INFO = {
  counsellor: {
    title: 'Admission Counselling Desk',
    subtitle: 'Unified 7-channel omnichannel timeline • Zero raw PII exposed to browser',
  },
  team_lead: {
    title: 'Pipeline & Allocation Command Center',
    subtitle: '5-stage Kanban board, auto-allocation routing rules & SLA monitoring',
  },
  manager_dpo: {
    title: 'Manager / DPO Control Tower',
    subtitle: 'Zero Data Leakage enforcement, device registry, hash-chained audit & unit economics',
  },
};

export function Header() {
  const { role, setStudentDrawerOpen, attemptBlockedExport } = useSecurity();
  const info = HEADER_INFO[role] || HEADER_INFO.counsellor;

  return (
    <header className="dpdp-print-hide flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-sm font-bold text-slate-900">{info.title}</h1>
          <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
            <ShieldCheck className="h-3 w-3" />
            Masked Tokens Only
          </span>
        </div>
        <p className="truncate text-[11px] text-slate-500">{info.subtitle}</p>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
          <Radio className="h-3 w-3 text-emerald-500 animate-pulse" />
          Live Sync
        </span>

        {/* Visible Export Leads trap button — triggers real HTTP 403 + BLOCKED_EXPORT alert */}
        <button
          onClick={attemptBlockedExport}
          title="Test Anti-Exfiltration Control (Triggers HTTP 403 & DPO Alert)"
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
        >
          <Download className="h-3.5 w-3.5" />
          Export Leads
        </button>

        {/* Live Student Simulator Drawer Trigger */}
        <button
          onClick={() => setStudentDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Smartphone className="h-3.5 w-3.5" />
          Student Simulator
        </button>
      </div>
    </header>
  );
}
