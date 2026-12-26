import React from 'react';
import { ShieldOff, RotateCcw, AlertTriangle, ServerCrash } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function AccessDeniedOverlay() {
  const { lockout, simulatedIp, deviceId, setSimulatedIp, setDeviceId } = useSecurity();

  if (!lockout) return null;

  return (
    <div className="fixed inset-0 top-[34px] z-40 flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-6">
      <div className="w-full max-w-lg rounded-2xl border border-red-500/40 bg-slate-900 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/15 ring-1 ring-red-500/40">
          <ShieldOff className="h-8 w-8 text-red-400" />
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-300 ring-1 ring-red-500/30">
          <AlertTriangle className="h-3.5 w-3.5" />
          HTTP 403 • {lockout.code || 'ACCESS_DENIED'}
        </span>

        <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
          403 ACCESS DENIED
        </h2>
        <p className="mt-1 text-sm font-semibold text-red-300">
          DPDP Zero Data Leakage Policy Triggered
        </p>

        <p className="mt-4 rounded-xl bg-slate-950/80 p-4 text-xs leading-relaxed text-slate-300 ring-1 ring-slate-800">
          {lockout.reason || 'Access to student records is strictly restricted to registered office devices on authorized office LAN IP ranges.'}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-left text-[11px] font-mono">
          <div className="rounded-lg bg-slate-950/70 p-2.5 ring-1 ring-slate-800">
            <div className="text-slate-500">Attempted IP</div>
            <div className="mt-0.5 font-semibold text-red-400">{lockout.ip || simulatedIp}</div>
          </div>
          <div className="rounded-lg bg-slate-950/70 p-2.5 ring-1 ring-slate-800">
            <div className="text-slate-500">Device ID</div>
            <div className="mt-0.5 font-semibold text-red-400">{lockout.deviceId || deviceId}</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-amber-300">
          <ServerCrash className="h-3.5 w-3.5" />
          <span>
            Incident logged in SHA-256 audit chain
            {lockout.auditSeq ? ` (Seq #${lockout.auditSeq})` : ''}
          </span>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            onClick={() => {
              setSimulatedIp('10.24.0.15');
              setDeviceId('DEV-GGN-01');
            }}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition shadow-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Switch Back to Office LAN & DEV-GGN-01
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">
          Or use the Security Simulator Bar at the top of the screen.
        </p>
      </div>
    </div>
  );
}
