import React, { useEffect, useState } from 'react';
import { ShieldOff, RotateCcw, Laptop, LogOut } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { apiRequest } from '../../lib/api.js';

export function AccessDeniedOverlay() {
  const { lockout, simulatedIp, deviceId, restoreAccess, logout } = useSecurity();
  const [devices, setDevices] = useState([]);
  const [selectedSwitch, setSelectedSwitch] = useState('DEV-MGR-01');

  const isRevoked = lockout?.code === 'DEVICE_REVOKED';

  // Fetch live active/revoked status from public non-PII /api/security/context
  useEffect(() => {
    if (!lockout) return;
    apiRequest('/api/security/context', { skipAuth: true, suppressLockout: true })
      .then((res) => {
        const list = res.registeredDevices || [];
        setDevices(list);
        const activeList = list.filter((d) => d.status === 'active');
        const preferred =
          activeList.find((d) => d.device_id === 'DEV-MGR-01') ||
          activeList.find((d) => d.device_id !== deviceId) ||
          activeList[0];
        if (preferred) {
          setSelectedSwitch(preferred.device_id);
        }
      })
      .catch(() => {});
  }, [lockout, deviceId]);

  if (!lockout) return null;

  const activeDevices = devices.filter((d) => d.status === 'active');
  const recommended =
    activeDevices.find((d) => d.device_id === 'DEV-MGR-01') ||
    activeDevices[0] ||
    { device_id: 'DEV-MGR-01', label: 'DPO Command Workstation' };

  const primaryTargetDevice = isRevoked
    ? recommended.device_id
    : activeDevices.some((d) => d.device_id === 'DEV-GGN-01')
    ? 'DEV-GGN-01'
    : recommended.device_id;

  const primaryLabel =
    isRevoked && primaryTargetDevice === 'DEV-MGR-01'
      ? 'Switch to DPO Workstation (DEV-MGR-01)'
      : isRevoked
      ? `Switch to ${recommended.label} (${recommended.device_id})`
      : `Restore Office LAN & ${primaryTargetDevice}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-100/95 dark:bg-[#0B0F19]/95 backdrop-blur-sm px-4 pb-6 pt-16 sm:p-6 sm:pt-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 text-center shadow-elevated dark:border-slate-800 dark:bg-[#111827] my-auto">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400">
          <ShieldOff className="h-6 w-6" strokeWidth={1.75} />
        </div>

        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
          HTTP 403 • {lockout.code || 'ACCESS_DENIED'}
        </p>

        <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isRevoked ? 'Workstation revoked' : 'Access restricted by policy'}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
          {lockout.reason ||
            'Student records are strictly restricted to registered office devices on authorized office LAN CIDR ranges.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 text-left font-mono text-[11px]">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#182132]">
            <div className="text-[10px] text-slate-400">Attempted IP</div>
            <div className="mt-0.5 font-semibold text-red-600 dark:text-red-400">{lockout.ip || simulatedIp}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#182132]">
            <div className="text-[10px] text-slate-400">Device ID</div>
            <div className="mt-0.5 font-semibold text-red-600 dark:text-red-400">{lockout.deviceId || deviceId}</div>
          </div>
        </div>

        {lockout.auditSeq && (
          <p className="mt-3 text-[11px] text-slate-400">
            Logged in SHA-256 audit chain at <span className="font-mono text-slate-600 dark:text-slate-300">Seq #{lockout.auditSeq}</span>
          </p>
        )}

        <div className="mt-6 space-y-2.5">
          {/* Primary Recovery Button — never loops back to a revoked device */}
          <button
            type="button"
            onClick={() => restoreAccess('10.24.0.15', primaryTargetDevice)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {primaryLabel}
          </button>

          {/* Secondary Active Device Picker */}
          {activeDevices.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
              <div className="relative flex-1 min-w-0">
                <Laptop className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <select
                  value={selectedSwitch}
                  onChange={(e) => setSelectedSwitch(e.target.value)}
                  aria-label="Switch active office device"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2 py-1.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200"
                >
                  {activeDevices.map((d) => (
                    <option key={d.device_id} value={d.device_id}>
                      {d.device_id} — {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => restoreAccess('10.24.0.15', selectedSwitch)}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200 dark:hover:bg-slate-800 transition"
              >
                Switch Device
              </button>
            </div>
          )}

          {/* Subtle Sign Out link */}
          <button
            type="button"
            onClick={logout}
            className="mt-2 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition pt-1"
          >
            <LogOut className="h-3 w-3" />
            Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
