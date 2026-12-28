import React from 'react';
import { ShieldAlert, X, FileSearch, Lock } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ExportBlockedModal() {
  const { exportBlockedModal, setExportBlockedModal, role, setRole, simulatedIp, deviceId } = useSecurity();

  if (!exportBlockedModal) return null;

  const isDpo = role === 'manager_dpo';

  return (
    <div
      className="dpdp-print-hide fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={() => setExportBlockedModal(null)}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-red-200 bg-white shadow-elevated dark:border-red-900/60 dark:bg-[#1E293B]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* High-Contrast Crimson Top Strip */}
        <div className="flex items-center justify-between border-b border-red-200/80 bg-red-50 px-5 py-3.5 dark:border-red-900/50 dark:bg-red-950/50">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
            <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
              HTTP 403 • BLOCKED_EXPORT
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExportBlockedModal(null)}
            aria-label="Close export blocked modal"
            className="rounded-md p-1 text-red-600/70 hover:bg-red-100 hover:text-red-800 dark:text-red-300/70 dark:hover:bg-red-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Bulk Export Blocked by Policy
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {exportBlockedModal.message ||
                'Zero Data Exfiltration Policy prohibits bulk CSV/Excel/JSON exports across all roles to prevent DPDP Rule 6(1) student data leaks.'}
            </p>
          </div>

          {/* Forensic Details Grid */}
          <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px]">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-[#111827]">
              <div className="text-[10px] text-slate-400">Device ID</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {exportBlockedModal.deviceId || deviceId}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-[#111827]">
              <div className="text-[10px] text-slate-400">Source IP</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {exportBlockedModal.ip || simulatedIp}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Critical incident recorded in SHA-256 tamper-evident Audit Trail.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setExportBlockedModal(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Dismiss
            </button>
            {isDpo && (
              <button
                type="button"
                onClick={() => {
                  setRole('manager_dpo');
                  setExportBlockedModal(null);
                  setTimeout(() => {
                    document.getElementById('audit-log-stream')?.scrollIntoView({ behavior: 'smooth' });
                  }, 150);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
              >
                <FileSearch className="h-3.5 w-3.5" />
                Switch to DPO Audit Log
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
