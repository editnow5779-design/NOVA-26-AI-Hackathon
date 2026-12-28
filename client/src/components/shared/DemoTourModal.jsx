import React, { useState } from 'react';
import { X, Compass, ArrowRight, ArrowLeft, Play } from 'lucide-react';
import { DEMO_TOUR_STEPS } from '../../lib/constants.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function DemoTourModal() {
  const {
    demoTourOpen,
    setDemoTourOpen,
    setActiveView,
    allowedViews,
    setSimulatedIp,
    attemptBlockedExport,
    setStudentDrawerOpen,
    setStudentPortalOpen,
    setCommandPaletteOpen,
    pushToast,
  } = useSecurity();

  const [stepIdx, setStepIdx] = useState(0);

  if (!demoTourOpen) return null;

  const step = DEMO_TOUR_STEPS[stepIdx] || DEMO_TOUR_STEPS[0];
  const progress = ((stepIdx + 1) / DEMO_TOUR_STEPS.length) * 100;

  const runAction = (action) => {
    switch (action) {
      case 'view_counsellor':
        setActiveView('counsellor');
        break;
      case 'simulate_wifi_403':
        setSimulatedIp('49.36.82.11');
        break;
      case 'test_export_403':
        attemptBlockedExport();
        break;
      case 'open_simulator':
        setStudentDrawerOpen(true);
        break;
      case 'open_portal':
        setStudentPortalOpen(true);
        break;
      case 'open_cmd':
        setCommandPaletteOpen(true);
        break;
      case 'view_dpo':
        if (allowedViews.includes('manager_dpo')) {
          setActiveView('manager_dpo');
        } else {
          pushToast({
            type: 'info',
            title: 'Sign in as Manager / DPO',
            message: 'Sign out and use meera@educrm.in / EduCRM@2026 to inspect the Audit Chain & ₹160/seat calculator.',
            duration: 5000,
          });
        }
        break;
      default:
        break;
    }
  };

  return (
    <div className="dpdp-print-hide fixed bottom-4 left-3 right-3 sm:left-5 sm:right-auto sm:w-[360px] z-[65] rounded-2xl border border-indigo-200/90 bg-white shadow-elevated overflow-hidden dark:border-indigo-500/40 dark:bg-[#1E293B]">
      {/* Progress bar */}
      <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-indigo-600 to-teal-500 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Compass className="h-3.5 w-3.5" />
            <span>Interactive Judge Tour • {stepIdx + 1}/{DEMO_TOUR_STEPS.length}</span>
          </div>
          <button
            type="button"
            onClick={() => setDemoTourOpen(false)}
            aria-label="Close demo tour"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div>
          <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">{step.title}</h4>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {step.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => runAction(step.action)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:border-indigo-500/40 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
        >
          <Play className="h-3 w-3" />
          {step.ctaLabel}
        </button>

        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/80">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3 w-3" /> Prev
          </button>
          <div className="flex gap-1">
            {DEMO_TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx ? 'w-4 bg-indigo-600 dark:bg-indigo-400' : 'w-1.5 bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          {stepIdx < DEMO_TOUR_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(DEMO_TOUR_STEPS.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              Next <ArrowRight className="h-3 w-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDemoTourOpen(false)}
              className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
