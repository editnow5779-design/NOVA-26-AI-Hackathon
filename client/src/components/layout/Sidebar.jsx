import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquareText,
  Kanban,
  ShieldAlert,
  ShieldCheck,
  LogOut,
  Lock,
  Link2,
  Database,
  Wifi,
  Laptop,
  X,
} from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { BrandLogo } from '../shared/BrandLogo.jsx';
import { ThemeSwitcher } from '../shared/ThemeSwitcher.jsx';

export function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { role, activeView, setActiveView, activeUser, simulatedIp, deviceId, lockout, logout } = useSecurity();
  const [shieldOpen, setShieldOpen] = useState(false);
  const popRef = useRef(null);

  useEffect(() => {
    if (!shieldOpen) return;
    const onOut = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) setShieldOpen(false);
    };
    document.addEventListener('mousedown', onOut);
    return () => document.removeEventListener('mousedown', onOut);
  }, [shieldOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [mobileOpen, onCloseMobile]);

  // Strict role-based workspace tabs — never show unauthorized views
  const navByRole = {
    counsellor: [
      { id: 'counsellor', label: 'Counsellor Desk', icon: MessageSquareText },
    ],
    team_lead: [
      { id: 'team_lead', label: 'Team Lead', icon: Kanban },
      { id: 'counsellor', label: 'Team Desk (All Leads)', icon: MessageSquareText },
    ],
    manager_dpo: [
      { id: 'manager_dpo', label: 'Manager / DPO', icon: ShieldAlert },
      { id: 'team_lead', label: 'Team Lead Pipeline', icon: Kanban },
      { id: 'counsellor', label: 'Counsellor Desk', icon: MessageSquareText },
    ],
  };

  const navItems = navByRole[role] || navByRole.counsellor;
  const isHealthy = !lockout;

  return (
    <>
      {/* Mobile/Tablet Backdrop Overlay */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="dpdp-print-hide fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={`dpdp-print-hide fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col border-r border-slate-200/90 bg-white shadow-elevated transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-[#111827] lg:static lg:z-auto lg:w-60 lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Authentic Brand Header */}
        <div className="flex h-14 items-center justify-between gap-2 px-4 border-b border-slate-200/90 dark:border-slate-800">
          <BrandLogo />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <div className="flex-1 px-3 py-4 space-y-4 overflow-y-auto scroll-thin">
          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id);
                    onCloseMobile?.();
                  }}
                  className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {role === 'counsellor' && (
            <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-[10px] font-medium text-slate-500 dark:border-slate-800 dark:bg-[#182132] dark:text-slate-400">
              <Lock className="h-3 w-3 shrink-0 text-slate-400" />
              <span>Role: Counsellor • Own Queue Only</span>
            </div>
          )}
          {role === 'team_lead' && (
            <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-[10px] font-medium text-slate-500 dark:border-slate-800 dark:bg-[#182132] dark:text-slate-400">
              <Lock className="h-3 w-3 shrink-0 text-slate-400" />
              <span>DPO Control Tower restricted</span>
            </div>
          )}
        </div>

        {/* Compact Interactive DPDP Shield + Inline Collapsible Safeguards */}
        <div ref={popRef} className="pt-1 space-y-2">
          <button
            type="button"
            onClick={() => setShieldOpen((o) => !o)}
            aria-expanded={shieldOpen}
            className={`w-full rounded-xl border p-3 text-left transition ${
              isHealthy
                ? 'border-emerald-200/80 bg-emerald-50/60 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50'
                : 'border-red-200 bg-red-50 hover:bg-red-100/70 dark:border-red-900/60 dark:bg-red-950/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isHealthy ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                DPDP Shield: {isHealthy ? 'Active' : 'Locked'}
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isHealthy ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'
                }`}
              />
            </div>
            <div className="mt-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-400 truncate">
              {simulatedIp} • {deviceId}
            </div>
          </button>

          {shieldOpen && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3 shadow-hairline dark:border-slate-700 dark:bg-[#182132] space-y-2.5 text-[11px] transition-all">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2 dark:border-slate-700">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Live Safeguards</span>
                <button
                  type="button"
                  onClick={() => setShieldOpen(false)}
                  aria-label="Close Live Safeguards"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><Lock className="h-3 w-3 text-emerald-500" /> PII Vault</span>
                  <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">AES-256-GCM</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><Link2 className="h-3 w-3 text-emerald-500" /> Audit Chain</span>
                  <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">SHA-256</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><Database className="h-3 w-3 text-indigo-500" /> Query Cap</span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">≤25 rows</span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/80 dark:border-slate-700">
                  <span className="inline-flex items-center gap-1.5"><Wifi className="h-3 w-3 text-slate-400" /> Office IP</span>
                  <span className="font-mono text-[10px]">{simulatedIp}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><Laptop className="h-3 w-3 text-slate-400" /> Device</span>
                  <span className="font-mono text-[10px]">{deviceId}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls: Theme Switcher + User Profile + Sign Out */}
      <div className="p-3 border-t border-slate-200/90 dark:border-slate-800 space-y-2.5">
        <ThemeSwitcher />

        <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-[#182132]">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
            {activeUser.userName.split(' ').map((n) => n[0]).join('')}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {activeUser.userName}
            </div>
            <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
              {activeUser.label}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              logout();
            }}
            title="Sign Out"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </aside>
    </>
  );
}
