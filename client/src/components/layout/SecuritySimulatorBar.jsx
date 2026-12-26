import React from 'react';
import { ShieldCheck, ShieldAlert, ChevronUp, ChevronDown, Wifi, Laptop, RotateCcw } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { NETWORK_OPTIONS, DEVICE_OPTIONS } from '../../lib/constants.js';

export function SecuritySimulatorBar() {
  const {
    simulatedIp,
    setSimulatedIp,
    deviceId,
    setDeviceId,
    lockout,
    simulatorBarOpen,
    setSimulatorBarOpen,
  } = useSecurity();

  const isAuthorized = !lockout;

  return (
    <div className="dpdp-print-hide relative z-50 border-b border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold tracking-wide ${
              isAuthorized
                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40 animate-pulse'
            }`}
          >
            {isAuthorized ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {isAuthorized ? 'ZERO-TRUST GATE: AUTHORIZED' : '403 POLICY LOCKOUT ACTIVE'}
          </span>
          <span className="hidden text-slate-400 sm:inline">
            Security Simulator (Demo Controls)
          </span>
        </div>

        {simulatorBarOpen && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Network Toggle */}
            <div className="flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-400 hidden md:inline">Network:</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-700/80">
                {NETWORK_OPTIONS.map((opt) => {
                  const active = simulatedIp === opt.ip;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setSimulatedIp(opt.ip)}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                        active
                          ? opt.allowed
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-red-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {opt.id === 'office' ? 'Office LAN (10.24.0.15)' : 'Home Wi-Fi (49.36.82.11)'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Device Toggle */}
            <div className="flex items-center gap-1.5">
              <Laptop className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-400 hidden md:inline">Device:</span>
              <select
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                aria-label="Simulated Device"
                className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-100 ring-1 ring-slate-700 focus:outline-none focus:ring-indigo-500"
              >
                {DEVICE_OPTIONS.map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.label}
                  </option>
                ))}
              </select>
            </div>

            {!isAuthorized && (
              <button
                onClick={() => {
                  setSimulatedIp('10.24.0.15');
                  setDeviceId('DEV-GGN-01');
                }}
                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-emerald-500 transition"
              >
                <RotateCcw className="h-3 w-3" />
                Restore Office Access
              </button>
            )}
          </div>
        )}

        <button
          onClick={() => setSimulatorBarOpen(!simulatorBarOpen)}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 transition"
        >
          {simulatorBarOpen ? (
            <>
              Hide <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Simulate <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
