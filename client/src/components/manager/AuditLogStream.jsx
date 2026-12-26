import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Search, Link2, CheckCircle2, Loader2, Bug, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { formatDateTime } from '../../lib/formatters.js';

const SEVERITY_STYLE = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  info: 'bg-slate-100 text-slate-700 border-slate-200',
};

const ACTION_FILTERS = [
  'all',
  'BLOCKED_EXPORT',
  'BLOCKED_PRINT',
  'UNAUTHORIZED_ACCESS',
  'MINOR_OUTREACH_BLOCKED',
  'PROFILE_VIEW',
  'CHANNEL_OUTBOUND',
  'CHANNEL_INBOUND',
  'CONSENT_VERIFIED',
  'DEVICE_REVOKED',
  'LEAD_CAPTURED',
  'LEAD_DEDUPLICATED',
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
      pushToast({
        type: res.valid ? 'success' : 'danger',
        title: res.valid ? 'SHA-256 Chain Integrity VERIFIED' : 'AUDIT TAMPER DETECTED!',
        message: res.valid
          ? `All ${res.totalEntries} rows linked cleanly from GENESIS to head.`
          : res.reason,
        duration: 5000,
      });
      onVerified();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Verification Error', message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleToggleTamper = async () => {
    setTampering(true);
    try {
      if (!tamperActive) {
        const res = await apiRequest('/api/audit/simulate-tamper', { method: 'POST' });
        setVerifyResult(res.verify);
        pushToast({
          type: 'danger',
          title: `DB Tamper Simulated at Seq #${res.tamperedSeq}!`,
          message: 'Compliance score dropped by 50 pts. Hash chain check immediately caught the mutation.',
          duration: 6000,
        });
      } else {
        const res = await apiRequest('/api/audit/restore-tamper', { method: 'POST' });
        setVerifyResult(res.verify);
        pushToast({
          type: 'success',
          title: `Valid Chain Restored (Seq #${res.restoredSeq || tamperedSeq})`,
          message: 'Original row restored — cryptographic chain verified intact.',
          duration: 4500,
        });
      }
      onVerified();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Tamper Demo Failed', message: err.message });
    } finally {
      setTampering(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Tamper-Evident SHA-256 Audit Log Stream</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
              {total} total entries
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Every view, message, denial, and blocked export is hash-chained to the previous entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === 'manager_dpo' && (
            <button
              onClick={handleToggleTamper}
              disabled={tampering}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition disabled:opacity-60 ${
                tamperActive
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {tampering ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : tamperActive ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Bug className="h-3.5 w-3.5" />
              )}
              {tamperActive ? 'Restore Valid Chain' : 'Demo: Simulate DB Tamper'}
            </button>
          )}
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {verifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Verify Chain Integrity
          </button>
        </div>
      </div>

      {/* Verification Banner */}
      {verifyResult && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            verifyResult.valid
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {verifyResult.valid ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-red-600" />
            )}
            <span>
              {verifyResult.valid
                ? `VALID CHAIN — ${verifyResult.totalEntries} entries cryptographically verified (GENESIS → Head)`
                : `BROKEN CHAIN at Seq #${verifyResult.brokenAtSeq}: ${verifyResult.reason}`}
            </span>
          </div>
          <span className="font-mono text-[10px] opacity-80">
            Head: {verifyResult.headHash?.slice(0, 18)}...
          </span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              onFilterChange({ q: e.target.value, action });
            }}
            placeholder="Filter by action, token, device, IP..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            onFilterChange({ q: search, action: e.target.value });
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          {ACTION_FILTERS.map((af) => (
            <option key={af} value={af}>
              {af === 'all' ? 'All Actions' : af}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Table */}
      <div className="overflow-x-auto max-h-80 overflow-y-auto scroll-thin rounded-xl border border-slate-200">
        <table className="w-full text-left text-[11px]">
          <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2">Seq</th>
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Actor / Device</th>
              <th className="px-3 py-2">IP</th>
              <th className="px-3 py-2">Entity</th>
              <th className="px-3 py-2">Hash Chain (prev → entry)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(logs || []).map((log) => (
              <tr key={log.id} className={log.severity === 'critical' ? 'bg-red-50/50' : ''}>
                <td className="px-3 py-2 font-mono font-bold text-slate-500 tabular-nums">#{log.seq}</td>
                <td className="px-3 py-2 text-slate-500 whitespace-nowrap tabular-nums">
                  {formatDateTime(log.created_at)}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                      SEVERITY_STYLE[log.severity] || SEVERITY_STYLE.info
                    }`}
                  >
                    {log.action}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <div className="font-semibold text-slate-800">{log.actor_name}</div>
                  <div className="font-mono text-[9px] text-slate-500">{log.device_id}</div>
                </td>
                <td className="px-3 py-2 font-mono text-slate-600">{log.ip_address}</td>
                <td className="px-3 py-2 font-mono text-[10px] text-indigo-700 max-w-[140px] truncate">
                  {log.entity_id}
                </td>
                <td className="px-3 py-2 font-mono text-[9px] text-slate-500 whitespace-nowrap">
                  <span className="text-slate-400">{log.prev_hash === 'GENESIS' ? 'GENESIS' : log.prev_hash.slice(0, 7)}</span>
                  {' → '}
                  <span className="font-semibold text-emerald-700">{log.entry_hash.slice(0, 10)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
