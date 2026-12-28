import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  User,
  MessageSquareText,
  Kanban,
  ShieldAlert,
  Smartphone,
  Download,
  WifiOff,
  RotateCcw,
  CornerDownLeft,
  Lock,
  GraduationCap,
  Compass,
} from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { apiRequest } from '../../lib/api.js';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    allowedViews,
    role,
    setStudentDrawerOpen,
    setStudentPortalOpen,
    setDemoTourOpen,
    attemptBlockedExport,
    simulatedIp,
    setSimulatedIp,
    setDeviceId,
    jumpToStudent,
    lockout,
  } = useSecurity();

  const [query, setQuery] = useState('');
  const [students, setStudents] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    setTimeout(() => inputRef.current?.focus(), 10);
    if (!lockout) {
      const lim = role === 'counsellor' ? 25 : 200;
      apiRequest(`/api/students?limit=${lim}`, { suppressLockout: true })
        .then((res) => setStudents(res.students || []))
        .catch(() => setStudents([]));
    }
  }, [commandPaletteOpen, lockout, role]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const allViewActions = [
      { id: 'nav-counsellor', view: 'counsellor', group: 'Views', label: role === 'team_lead' ? 'Team Desk (All Leads)' : 'Counsellor Desk', hint: '3-pane workspace', icon: MessageSquareText, run: () => setActiveView('counsellor') },
      { id: 'nav-teamlead', view: 'team_lead', group: 'Views', label: 'Team Lead Pipeline', hint: 'Kanban & routing', icon: Kanban, run: () => setActiveView('team_lead') },
      { id: 'nav-manager', view: 'manager_dpo', group: 'Views', label: 'Manager / DPO Control Tower', hint: 'Audit, devices & cost', icon: ShieldAlert, run: () => setActiveView('manager_dpo') },
    ];

    const actions = [
      ...allViewActions.filter((a) => allowedViews.includes(a.view)),
      { id: 'act-simulator', group: 'Quick Actions', label: 'Open Student Simulator', hint: 'Enquiry / inbound WA', icon: Smartphone, run: () => setStudentDrawerOpen(true) },
      { id: 'act-portal', group: 'Quick Actions', label: 'Open Public Student Portal', hint: 'Compare 6 universities', icon: GraduationCap, run: () => setStudentPortalOpen(true) },
      { id: 'act-tour', group: 'Quick Actions', label: 'Start Interactive Demo Tour', hint: '7-step guided walkthrough', icon: Compass, run: () => setDemoTourOpen(true) },
      { id: 'act-export', group: 'Security Tests', label: 'Export Leads (Test 403)', hint: 'BLOCKED_EXPORT modal', icon: Download, run: () => attemptBlockedExport() },
      simulatedIp !== '49.36.82.11'
        ? { id: 'act-wifi-block', group: 'Security Tests', label: 'Toggle Home Wi-Fi Lockout', hint: '49.36.82.11 (403)', icon: WifiOff, run: () => setSimulatedIp('49.36.82.11') }
        : {
            id: 'act-wifi-restore',
            group: 'Security Tests',
            label: 'Restore Office LAN Access',
            hint: '10.24.0.15 • DEV-GGN-01',
            icon: RotateCcw,
            run: () => {
              setSimulatedIp('10.24.0.15');
              setDeviceId('DEV-GGN-01');
            },
          },
    ];

    const studentItems = students.map((s) => ({
      id: `stu-${s.id}`,
      group: 'Students',
      label: s.full_name,
      hint: `${s.course_interest} • ${s.language}`,
      minorLocked: s.is_minor && s.parental_consent_status !== 'verified',
      icon: User,
      run: () => jumpToStudent(s.id),
    }));

    const combined = [...actions, ...studentItems];
    if (!q) return combined.slice(0, 14);
    return combined.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    );
  }, [query, students, simulatedIp, allowedViews, role, setActiveView, setStudentDrawerOpen, setStudentPortalOpen, setDemoTourOpen, attemptBlockedExport, setSimulatedIp, setDeviceId, jumpToStudent]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); setCommandPaletteOpen(false); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0)); }
      else if (e.key === 'Enter' && items[activeIndex]) { e.preventDefault(); items[activeIndex].run(); setCommandPaletteOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, items, activeIndex, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  let lastGroup = '';

  return (
    <div
      className="dpdp-print-hide fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/40 backdrop-blur-[2px] pt-[8vh] sm:pt-[12vh] px-3 sm:px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-[#1E293B]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <Search className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to student, view, or security test..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto scroll-thin py-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-400">No matching results.</div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = idx === activeIndex;
              return (
                <React.Fragment key={item.id}>
                  {showGroup && (
                    <div className="px-4 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => { item.run(); setCommandPaletteOpen(false); }}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} strokeWidth={1.75} />
                      <span className="truncate font-medium">{item.label}</span>
                      {item.minorLocked && <Lock className="h-3 w-3 shrink-0 text-amber-500" />}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-400">{item.hint}</span>
                      {active && <CornerDownLeft className="h-3 w-3 text-slate-400" />}
                    </div>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span><kbd className="font-mono font-semibold">↑↓</kbd> Navigate</span>
            <span><kbd className="font-mono font-semibold">↵</kbd> Open</span>
            <span><kbd className="font-mono font-semibold">Esc</kbd> Close</span>
          </div>
          <span className="font-mono text-slate-400">Zero Raw PII</span>
        </div>
      </div>
    </div>
  );
}
