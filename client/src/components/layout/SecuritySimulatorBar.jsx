import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Wifi, Laptop, RotateCcw, ShieldAlert, Check } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { NETWORK_OPTIONS, DEVICE_OPTIONS } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';

export function SecuritySimulatorPill() {
  const {
    simulatedIp,
    setSimulatedIp,
    deviceId,
    setDeviceId,
    lockout,
    simulatorBarOpen,
    setSimulatorBarOpen,
    refreshTick,
  } = useSecurity();

  const ref = useRef(null);
  const [liveDevices, setLiveDevices] = useState([]);
  const isAuthorized = !lockout;
  const matchedNet = NETWORK_OPTIONS.find((n) => n.ip === simulatedIp);
  const networkLabel = matchedNet?.short || 'Office LAN';

  // Load live registered device status from /api/security/context (refreshes on revoke/restore & open)
  useEffect(() => {
    let active = true;
    apiRequest('/api/security/context', { skipAuth: true, suppressLockout: true })
      .then((res) => {
        if (active && Array.isArray(res.registeredDevices)) {
          setLiveDevices(res.registeredDevices);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [simulatorBarOpen, refreshTick, deviceId]);

  // Close dropdown on outside click OR Escape key
  useEffect(() => {
    if (!simulatorBarOpen) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setSimulatorBarOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setSimulatorBarOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [simulatorBarOpen, setSimulatorBarOpen]);

  // Build full list: all live registered devices + Unregistered Personal Laptop test option
  const registeredList = liveDevices.length
    ? liveDevices.map((d) => ({
        id: d.device_id,
        label: d.label,
        branch: d.branch,
        status: d.status,
        unregistered: false,
      }))
    : DEVICE_OPTIONS.filter((d) => d.id !== 'DEV-PERSONAL-99').map((d) => ({
        id: d.id,
        label: d.label,
        branch: '',
        status: 'active',
        unregistered: false,
      }));

  const deviceEntries = [
    ...registeredList,
    {
      id: 'DEV-PERSONAL-99',
      label: 'Unregistered Personal Laptop',
      branch: 'Untrusted',
      status: 'unregistered',
      unregistered: true,
    },
  ];

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setSimulatorBarOpen(!simulatorBarOpen)}
        aria-expanded={simulatorBarOpen}
        aria-label="Open security simulator"
        className={`inline-flex h-8 sm:h-auto items-center gap-1 sm:gap-1.5 rounded-full border px-2 sm:px-2.5 sm:py-1 text-[11px] font-medium transition whitespace-nowrap ${
          isAuthorized
            ? 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200 dark:hover:bg-slate-800'
            : 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
            isAuthorized ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'
          }`}
        />
        <span className="hidden xl:inline">{networkLabel}</span>
        <span className="hidden xl:inline text-slate-300 dark:text-slate-600">•</span>
        <span className="font-mono text-[10px] max-w-[74px] sm:max-w-none truncate">{deviceId}</span>
        <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" strokeWidth={1.75} />
      </button>

      {simulatorBarOpen && (
        <div className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-popover z-50 dark:border-slate-700 dark:bg-[#1E293B] space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
              Security Simulator
            </span>
            <span className="text-[10px] text-slate-400">Esc to close</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Wifi className="h-3 w-3" /> Network CIDR
            </div>
            {NETWORK_OPTIONS.map((opt) => {
              const active = simulatedIp === opt.ip;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSimulatedIp(opt.ip);
                    setSimulatorBarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                    active
                      ? 'bg-slate-100 text-slate-950 font-semibold dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${opt.allowed ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <span className="truncate flex items-center gap-1.5">
                      <span>{opt.short || (opt.id === 'office' ? 'Office LAN' : 'Home Wi-Fi')}</span>
                      <span className="font-mono text-[10px] text-slate-400">{opt.ip}</span>
                      {!opt.allowed && (
                        <span className="rounded bg-slate-100 px-1.5 py-px text-[9px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Simulates 403
                        </span>
                      )}
                    </span>
                  </div>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-2.5 dark:border-slate-700">
            <div className="flex items-center justify-between px-1">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <Laptop className="h-3 w-3" /> Endpoint Device
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {registeredList.filter((d) => d.status === 'active').length}/{registeredList.length} active
              </span>
            </div>
            <div className="space-y-0.5 max-h-60 overflow-y-auto scroll-thin">
              {deviceEntries.map((dev) => {
                const active = deviceId === dev.id;
                const isRevoked = dev.status === 'revoked';
                const isBad = isRevoked || dev.unregistered;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => {
                      setDeviceId(dev.id);
                      setSimulatorBarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-slate-100 text-slate-950 font-semibold dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isBad ? 'bg-red-500' : 'bg-emerald-500'}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-semibold truncate">{dev.id}</span>
                          {isRevoked && (
                            <span className="rounded bg-red-100 px-1.5 py-px text-[9px] font-bold uppercase text-red-700 dark:bg-red-950/70 dark:text-red-300">
                              Revoked
                            </span>
                          )}
                          {dev.unregistered && (
                            <span className="rounded bg-slate-100 px-1.5 py-px text-[9px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              Simulates 403
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[10px] font-normal text-slate-400">{dev.label}</div>
                      </div>
                    </div>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SecuritySimulatorBar() {
  const { lockout, simulatedIp, deviceId, restoreAccess } = useSecurity();
  const [fallbackDevice, setFallbackDevice] = React.useState('DEV-MGR-01');

  React.useEffect(() => {
    if (!lockout) return;
    fetch('/api/security/context')
      .then((r) => r.json())
      .then((res) => {
        const activeList = (res.registeredDevices || []).filter((d) => d.status === 'active');
        const preferred =
          activeList.find((d) => d.device_id === 'DEV-MGR-01') ||
          activeList.find((d) => d.device_id !== deviceId) ||
          activeList[0];
        if (preferred) setFallbackDevice(preferred.device_id);
      })
      .catch(() => {});
  }, [lockout, deviceId]);

  if (!lockout) return null;

  const isRevoked = lockout.code === 'DEVICE_REVOKED';
  const recoveryDevice = isRevoked ? fallbackDevice : deviceId === 'DEV-PERSONAL-99' ? fallbackDevice : deviceId;

  const recoveryIp = simulatedIp === '49.36.82.11' ? '10.24.0.15' : simulatedIp;

  return (
    <div className="dpdp-print-hide relative z-50 flex flex-wrap sm:flex-nowrap min-h-9 items-center justify-between gap-2 bg-red-600 px-3 sm:px-4 py-1.5 text-xs text-white">
      <div className="flex items-center gap-2 min-w-0">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium">
          403 Policy Lockout ({lockout.code}) — <span className="font-mono">{simulatedIp}</span> • <span className="font-mono">{deviceId}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={() => restoreAccess(recoveryIp, recoveryDevice)}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/25 transition whitespace-nowrap"
      >
        <RotateCcw className="h-3 w-3" />
        {isRevoked ? `Switch to ${recoveryDevice}` : 'Restore Access'}
      </button>
    </div>
  );
}
