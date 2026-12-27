import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecurityWatermark } from '../layout/SecurityWatermark.jsx';
import { KpiOverview } from './KpiOverview.jsx';
import { DeviceRegistry } from './DeviceRegistry.jsx';
import { AuditLogStream } from './AuditLogStream.jsx';
import { CostCalculator } from './CostCalculator.jsx';

export function ManagerView() {
  const { refreshTick, lockout } = useSecurity();
  const [analytics, setAnalytics] = useState(null);
  const [devices, setDevices] = useState([]);
  const [allowedIps, setAllowedIps] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [tamperState, setTamperState] = useState({ active: false, seq: null });
  const [auditFilters, setAuditFilters] = useState({ q: '', action: 'all' });

  const loadAll = useCallback(async (filters = auditFilters) => {
    if (lockout) return;
    try {
      const qParams = new URLSearchParams({ limit: '80' });
      if (filters.q) qParams.set('q', filters.q);
      if (filters.action && filters.action !== 'all') qParams.set('action', filters.action);

      const [anRes, devRes, audRes] = await Promise.all([
        apiRequest('/api/analytics/overview'),
        apiRequest('/api/security/devices'),
        apiRequest(`/api/audit/logs?${qParams.toString()}`),
      ]);
      setAnalytics(anRes);
      setDevices(devRes.devices || []);
      setAllowedIps(devRes.allowedIps || []);
      setAuditLogs(audRes.logs || []);
      setAuditTotal(audRes.total || 0);
      setTamperState({ active: Boolean(audRes.tamperActive), seq: audRes.tamperedSeq || null });
    } catch {
      // handled globally
    }
  }, [lockout, auditFilters]);

  useEffect(() => {
    loadAll();
  }, [refreshTick, lockout, loadAll]);

  const handleFilterChange = (nextFilters) => {
    setAuditFilters(nextFilters);
    loadAll(nextFilters);
  };

  return (
    <div className="relative flex-1 overflow-y-auto overflow-x-hidden scroll-thin bg-[#F1F5F9] dark:bg-[#0B0F19] p-3 sm:p-6 space-y-5 sm:space-y-6">
      <SecurityWatermark />

      <KpiOverview
        kpis={analytics?.kpis}
        funnel={analytics?.funnel}
        channelVolume={analytics?.channelVolume}
      />

      <DeviceRegistry
        devices={devices}
        allowedIps={allowedIps}
        onChanged={() => loadAll()}
      />

      <AuditLogStream
        logs={auditLogs}
        total={auditTotal}
        tamperActive={tamperState.active}
        tamperedSeq={tamperState.seq}
        onFilterChange={handleFilterChange}
        onVerified={() => loadAll()}
      />

      <CostCalculator />
    </div>
  );
}
