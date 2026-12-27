import React from 'react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { formatRelativeTime } from '../../lib/formatters.js';

function ipInCidr(ip, cidr) {
  if (!ip || !cidr) return false;
  const toInt = (s) => {
    const parts = s.trim().split('.');
    if (parts.length !== 4) return null;
    return parts.reduce((acc, p) => ((acc << 8) + Number(p)) >>> 0, 0);
  };
  const [range, bitsStr] = cidr.split('/');
  const ipInt = toInt(ip);
  const rangeInt = toInt(range);
  if (ipInt === null || rangeInt === null) return false;
  const bits = bitsStr === undefined ? 32 : Number(bitsStr);
  const mask = bits === 0 ? 0 : (~((1 << (32 - bits)) - 1)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

export function DeviceRegistry({ devices, allowedIps, onChanged }) {
  const { pushToast, deviceId: currentDeviceId, verifyGate, simulatedIp, role } = useSecurity();

  const activeDeviceCount = (devices || []).filter((d) => d.status === 'active').length;

  const handleToggleDevice = async (dev) => {
    const isRevoking = dev.status === 'active';
    if (isRevoking && activeDeviceCount <= 1) {
      pushToast({
        type: 'warning',
        title: 'Cannot revoke last active device',
        message: 'Restore another office workstation before revoking this one.',
      });
      return;
    }
    const endpoint = `/api/security/devices/${dev.device_id}/${isRevoking ? 'revoke' : 'restore'}`;
    try {
      await apiRequest(endpoint, { method: 'POST' });
      pushToast({ type: isRevoking ? 'danger' : 'success', title: isRevoking ? `${dev.device_id} revoked` : `${dev.device_id} restored`, message: isRevoking ? 'Endpoint locked out immediately.' : 'Endpoint restored.' });
      onChanged();
      if (isRevoking && dev.device_id === currentDeviceId) verifyGate(simulatedIp, currentDeviceId, role);
    } catch (err) {
      pushToast({ type: 'danger', title: 'Action failed', message: err.message });
    }
  };

  const activeIpCount = (allowedIps || []).filter((i) => Number(i.is_active) === 1).length;

  const handleToggleIp = async (ipEntry) => {
    const isActive = Number(ipEntry.is_active) === 1;
    const isCurrentLan = ipInCidr(simulatedIp, ipEntry.cidr);
    if (isActive && isCurrentLan) {
      pushToast({
        type: 'warning',
        title: 'Current LAN protected',
        message: 'Cannot disable the office LAN you are currently connected from. Switch to another branch LAN first (e.g., Noida 10.25.0.22).',
      });
      return;
    }
    if (isActive && activeIpCount <= 1) {
      pushToast({
        type: 'warning',
        title: 'Last active LAN protected',
        message: 'Cannot disable the last remaining active office LAN CIDR.',
      });
      return;
    }
    try {
      await apiRequest(`/api/security/ips/${ipEntry.id}/toggle`, { method: 'POST' });
      pushToast({ type: isActive ? 'warning' : 'success', title: `CIDR ${ipEntry.cidr} ${isActive ? 'disabled' : 'enabled'}` });
      onChanged();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update blocked', message: err.message });
    }
  };

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white shadow-card overflow-hidden dark:border-slate-800 dark:bg-[#111827]">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
        <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Office Devices & Allowed IPs</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Revoking a workstation immediately triggers HTTP 403 on all student routes.</p>
      </div>

      <div className="overflow-x-auto scroll-thin">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-slate-200/80 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#182132] dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Device ID</th>
              <th className="px-5 py-3">Workstation</th>
              <th className="px-5 py-3">Assigned</th>
              <th className="px-5 py-3">Last Seen</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {(devices || []).map((dev) => {
              const active = dev.status === 'active';
              const isThisPc = dev.device_id === currentDeviceId;
              const isLastActive = active && activeDeviceCount <= 1;
              return (
                <tr key={dev.device_id} className={active ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40' : 'bg-red-50/40 dark:bg-red-950/25'}>
                  <td className="px-5 py-3.5 font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-2">
                      <span>{dev.device_id}</span>
                      {isThisPc && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wide text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300">
                          This PC
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{dev.label}</div>
                    <div className="text-[10px] text-slate-400">{dev.branch} • {dev.os_info}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{dev.assigned_user_name || '—'}</td>
                  <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 tabular-nums">{formatRelativeTime(dev.last_seen_at)}</td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      {active ? 'Active' : 'Revoked'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      disabled={isLastActive}
                      title={isLastActive ? 'Last active device cannot be revoked' : isThisPc && active ? 'Warning: revoking this device will lock out this session' : ''}
                      onClick={() => handleToggleDevice(dev)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        isLastActive
                          ? 'border border-slate-200 text-slate-300 cursor-not-allowed dark:border-slate-800 dark:text-slate-600'
                          : active
                          ? 'border border-slate-200 text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {active ? 'Revoke' : 'Restore'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-4 sm:px-5 py-4 border-t border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0E1422]">
        {(allowedIps || []).map((ip) => {
          const active = Number(ip.is_active) === 1;
          const isCurrentLan = ipInCidr(simulatedIp, ip.cidr);
          const protectedLan = active && (isCurrentLan || activeIpCount <= 1);
          return (
            <div key={ip.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#182132]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100">{ip.cidr}</span>
                  {isCurrentLan && (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300">
                      Current LAN
                    </span>
                  )}
                </div>
                <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">{ip.label}</div>
              </div>
              <button
                onClick={() => handleToggleIp(ip)}
                title={
                  isCurrentLan && active
                    ? 'Switch to another branch LAN (e.g., Noida 10.25.0.22) before disabling this CIDR'
                    : ''
                }
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                  protectedLan
                    ? 'border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500 cursor-not-allowed'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                {active ? 'Allowed' : 'Disabled'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
