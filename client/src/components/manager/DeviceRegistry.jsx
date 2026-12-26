import React from 'react';
import { Laptop, ShieldBan, RotateCcw, Wifi } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { formatRelativeTime } from '../../lib/formatters.js';

export function DeviceRegistry({ devices, allowedIps, onChanged }) {
  const { pushToast, deviceId: currentDeviceId, verifyGate, simulatedIp, role } = useSecurity();

  const handleToggleDevice = async (dev) => {
    const isRevoking = dev.status === 'active';
    const endpoint = `/api/security/devices/${dev.device_id}/${isRevoking ? 'revoke' : 'restore'}`;
    try {
      await apiRequest(endpoint, { method: 'POST' });
      pushToast({
        type: isRevoking ? 'danger' : 'success',
        title: isRevoking ? `Device ${dev.device_id} Revoked` : `Device ${dev.device_id} Restored`,
        message: isRevoking
          ? 'Device is immediately locked out from all protected student APIs.'
          : 'Device access restored in registry.',
      });
      onChanged();
      if (isRevoking && dev.device_id === currentDeviceId) {
        verifyGate(simulatedIp, currentDeviceId, role);
      }
    } catch (err) {
      pushToast({ type: 'danger', title: 'Action Failed', message: err.message });
    }
  };

  const handleToggleIp = async (ipEntry) => {
    try {
      await apiRequest(`/api/security/ips/${ipEntry.id}/toggle`, { method: 'POST' });
      pushToast({ type: 'warning', title: `CIDR ${ipEntry.cidr} Updated` });
      onChanged();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update Failed', message: err.message });
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Laptop className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Registered Office Devices & Allowed IPs</h3>
        </div>
        <span className="text-[11px] text-slate-500">1-Click Revoke locks out the endpoint instantly</span>
      </div>

      {/* Devices Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-2.5">Device ID</th>
              <th className="px-3.5 py-2.5">Workstation</th>
              <th className="px-3.5 py-2.5">Assigned Staff</th>
              <th className="px-3.5 py-2.5">Last Seen</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(devices || []).map((dev) => {
              const active = dev.status === 'active';
              return (
                <tr key={dev.device_id} className={active ? '' : 'bg-red-50/40'}>
                  <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">{dev.device_id}</td>
                  <td className="px-3.5 py-2.5">
                    <div className="font-medium text-slate-800">{dev.label}</div>
                    <div className="text-[10px] text-slate-500">{dev.branch} • {dev.os_info}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">{dev.assigned_user_name || '—'}</td>
                  <td className="px-3.5 py-2.5 text-slate-500 tabular-nums">{formatRelativeTime(dev.last_seen_at)}</td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-100 text-red-700 border border-red-200'
                      }`}
                    >
                      {active ? 'ACTIVE' : 'REVOKED'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      onClick={() => handleToggleDevice(dev)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {active ? (
                        <>
                          <ShieldBan className="h-3 w-3" /> Revoke Device
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3 w-3" /> Restore
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Allowed IP CIDR Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
        {(allowedIps || []).map((ip) => {
          const active = Number(ip.is_active) === 1;
          return (
            <div
              key={ip.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Wifi className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <div className="font-mono font-bold text-slate-900">{ip.cidr}</div>
                  <div className="truncate text-[10px] text-slate-500">{ip.label}</div>
                </div>
              </div>
              <button
                onClick={() => handleToggleIp(ip)}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {active ? 'Allowed' : 'Disabled'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
