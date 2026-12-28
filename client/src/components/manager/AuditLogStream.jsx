import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Search, CheckCircle2, Loader2, Bug, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { formatDateTime } from '../../lib/formatters.js';

const ACTION_FILTERS = [
  'all', 'BLOCKED_EXPORT', 'BLOCKED_PRINT', 'UNAUTHORIZED_ACCESS', 'LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT',
  'MINOR_OUTREACH_BLOCKED', 'CONSENT_WITHDRAWN', 'CONSENT_WITHDRAWN_BLOCKED', 'CONSENT_PREFS_UPDATED', 'CONSENT_RESTORED',
  'PROFILE_VIEW', 'CHANNEL_OUTBOUND', 'CHANNEL_INBOUND', 'CONSENT_VERIFIED',
  'DEVICE_REVOKED', 'LEAD_CAPTURED', 'LEAD_DEDUPLICATED',
];

export function AuditLogStream({ logs, total, tamperActive = false, tamperedSeq = null, onFilterChange, onVerified }) {
  const { pushToast, role } = useSecurity();
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('all');
  const [verifying, setVerifying] = useState(false);
  const [tampering, setTampering] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const res = await apiRequest('/api/audit/verify');
      setVerifyResult(res);
      pushToast({ type: res.valid ? 'success' : 'danger', title: res.valid ? 'Chain integrity verified' : 'Audit tamper detected', message: res.valid ? `All ${res.totalEntries} entries valid from GENESIS to head.` : res.reason, duration: 4500 });
      onVerified();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Verification error', message: err.message });
    } finally { setVerifying(false); }
  };

  const handleToggleTamper = async () => {
    setTampering(true);
    try {
      if (!tamperActive) {
        const res = await apiRequest('/api/audit/simulate-tamper', { method: 'POST' });
        setVerifyResult(res.verify);
        pushToast({ type: 'danger', title: `DB tamper simulated at Seq #${res.tamperedSeq}`, message: 'Compliance score dropped 50 pts.', duration: 5500 });
      } else {
        const res = await apiRequest('/api/audit/restore-tamper', { method: 'POST' });
        setVerifyResult(res.verify);
        pushToast({ type: 'success', title: `Chain restored (Seq #${res.restoredSeq || tamperedSeq})`, message: 'Verified valid.', duration: 4000 });
      }
      onVerified();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Tamper demo failed', message: err.message });
    } finally { setTampering(false); }
  };

  return (
    <div id="audit-log-stream" className="rounded-xl border border-slate-200/90 bg-white shadow-card overflow-hidden dark:border-slate-800 dark:bg-[#111827]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Audit Log Chain</h3>
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">{total} entries</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Append-only SHA-256 hash-chained log of every view, login, dispatch, and denial.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === 'manager_dpo' && (
            <button
              onClick={handleToggleTamper}
              disabled={tampering}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold border transition disabled:opacity-50 ${
                tamperActive
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-950/40 dark:text-indigo-300'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {tampering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : tamperActive ? <RotateCcw className="h-3.5 w-3.5" /> : <Bug className="h-3.5 w-3.5" />}
              {tamperActive ? 'Restore Valid Chain' : 'Demo: Simulate DB Tamper'}
            </button>
          )}
          <button onClick={handleVerify} disabled={verifying} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition">
            {verifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Verify Chain Integrity
          </button>
        </div>
      </div>

      {verifyResult && (
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5 text-xs ${verifyResult.valid ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300' : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'}`}>
          <div className="flex items-center gap-2 font-semibold">
            {verifyResult.valid ? <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400" />}
            <span>{verifyResult.valid ? `Valid chain — ${verifyResult.totalEntries} entries verified (GENESIS → Head)` : `Broken chain at Seq #${verifyResult.brokenAtSeq}: ${verifyResult.reason}`}</span>
          </div>
          <span className="font-mono text-[10px] opacity-75">{verifyResult.headHash?.slice(0, 16)}…</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0E1422]">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); onFilterChange({ q: e.target.value, action }); }}
            placeholder="Search action, token, device, IP..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 focus:outline-none"
          />
        </div>
        <select
          value={action}
          onChange={(e) => { setAction(e.target.value); onFilterChange({ q: search, action: e.target.value }); }}
          className="w-full sm:w-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200"
        >
          {ACTION_FILTERS.map((af) => <option key={af} value={af}>{af === 'all' ? 'All actions' : af}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto max-h-80 overflow-y-auto scroll-thin">
        <table className="w-full min-w-[740px] text-left text-[11px]">
          <thead className="sticky top-0 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200/80 dark:bg-[#182132] dark:text-slate-400 dark:border-slate-800">
            <tr>
              <th className="px-5 py-2.5">Seq</th>
              <th className="px-4 py-2.5">Time</th>
              <th className="px-4 py-2.5">Action</th>
              <th className="px-4 py-2.5">Actor / Device</th>
              <th className="px-4 py-2.5">IP</th>
              <th className="px-4 py-2.5">Entity</th>
              <th className="px-5 py-2.5">Hash Chain</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {(logs || []).map((log) => (
              <tr key={log.id} className={log.severity === 'critical' ? 'bg-red-50/40 dark:bg-red-950/25' : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'}>
                <td className="px-5 py-3 font-mono font-semibold text-slate-500 tabular-nums">#{log.seq}</td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">{formatDateTime(log.created_at)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-slate-800 dark:text-slate-200">
                    <span className={`h-1.5 w-1.5 rounded-full ${log.severity === 'critical' ? 'bg-red-500' : log.severity === 'warning' ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-800 dark:text-slate-200">{log.actor_name}</div>
                  <div className="font-mono text-[10px] text-slate-400">{log.device_id}</div>
                </td>
                <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{log.ip_address}</td>
                <td className="px-4 py-3 font-mono text-[10px] text-indigo-600 dark:text-indigo-400 max-w-[140px] truncate">{log.entity_id}</td>
                <td className="px-5 py-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                  {log.prev_hash === 'GENESIS' ? 'GENESIS' : log.prev_hash.slice(0, 6)} → <span className="text-emerald-700 dark:text-emerald-400 font-medium">{log.entry_hash.slice(0, 8)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
