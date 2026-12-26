import React from 'react';
import {
  Shield,
  MessageSquareText,
  Kanban,
  ShieldAlert,
  Lock,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { ROLE_META } from '../../lib/constants.js';

export function Sidebar() {
  const { role, setRole, activeUser, simulatedIp, deviceId, lockout } = useSecurity();

  const navItems = [
    {
      id: 'counsellor',
      label: 'Counsellor Desk',
      desc: '3-Pane Omnichannel',
      icon: MessageSquareText,
    },
    {
      id: 'team_lead',
      label: 'Team Lead',
      desc: 'Pipeline & Allocation',
      icon: Kanban,
    },
    {
      id: 'manager_dpo',
      label: 'Manager / DPO',
      desc: 'Security Control Tower',
      icon: ShieldAlert,
    },
  ];

  return (
    <aside className="dpdp-print-hide flex w-60 shrink-0 flex-col bg-[#0F172A] text-slate-100 border-r border-slate-800">
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-800/80">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-900/50">
          <GraduationCap className="h-5 w-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold tracking-tight text-white">EduCRM</span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
              DPDP
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Zero-Leakage Admissions</p>
        </div>
      </div>

      {/* Role Switcher */}
      <div className="px-3 py-3 border-b border-slate-800/80">
        <p className="px-1.5 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Instant Role Switcher (RBAC)
        </p>
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = role === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setRole(item.id)}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold">{item.label}</div>
                  <div className={`truncate text-[10px] ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Security Posture Summary */}
      <div className="px-3 py-3 space-y-2 flex-1">
        <p className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Active Safeguards
        </p>
        <div className="rounded-lg bg-slate-900/90 p-2.5 ring-1 ring-slate-800 space-y-2 text-[11px]">
          <div className="flex items-center gap-2 text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>AES-256-GCM PII Vault</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>SHA-256 Audit Chain</span>
          </div>
          <div className="flex items-center gap-2 text-indigo-300">
            <Shield className="h-3.5 w-3.5 shrink-0" />
            <span>Hard Cap: ≤25 rows/query</span>
          </div>
          <div className="pt-1.5 mt-1 border-t border-slate-800 font-mono text-[10px] text-slate-400 space-y-0.5">
            <div className="flex justify-between">
              <span>IP:</span>
              <span className={lockout ? 'text-red-400' : 'text-emerald-400'}>{simulatedIp}</span>
            </div>
            <div className="flex justify-between">
              <span>Device:</span>
              <span className={lockout ? 'text-red-400' : 'text-slate-200'}>{deviceId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Active User Profile Footer */}
      <div className="p-3 border-t border-slate-800/80">
        <div className="flex items-center gap-2.5 rounded-lg bg-slate-900/70 px-2.5 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300 ring-1 ring-indigo-500/30">
            {activeUser.userName.split(' ').map((n) => n[0]).join('')}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">{activeUser.userName}</div>
            <span className={`inline-block rounded border px-1.5 py-px text-[9px] font-semibold ${ROLE_META[role]?.badge}`}>
              {activeUser.label}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
