import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { SecurityWatermark } from '../layout/SecurityWatermark.jsx';
import { PipelineKanban } from './PipelineKanban.jsx';
import { AllocationRulesPanel } from './AllocationRulesPanel.jsx';
import { getSlaMeta } from '../../lib/formatters.js';

export function TeamLeadView() {
  const { refreshTick, lockout, pushToast, triggerRefresh } = useSecurity();
  const [columns, setColumns] = useState({});
  const [slaBreaches, setSlaBreaches] = useState([]);
  const [rules, setRules] = useState(null);
  const [counsellors, setCounsellors] = useState([]);
  const [counsellorPerf, setCounsellorPerf] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (lockout) return;
    try {
      const [boardRes, rulesRes, analyticsRes] = await Promise.all([
        apiRequest('/api/pipeline/board'),
        apiRequest('/api/allocation/rules'),
        apiRequest('/api/analytics/overview'),
      ]);
      setColumns(boardRes.columns || {});
      setSlaBreaches(boardRes.slaBreaches || []);
      setRules(rulesRes.rules);
      setCounsellors(rulesRes.counsellors || []);
      setCounsellorPerf(analyticsRes.counsellorPerf || []);
    } catch {
      // handled globally
    } finally {
      setLoading(false);
    }
  }, [lockout]);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshTick]);

  const handleMoveStage = async (studentId, nextStage) => {
    try {
      await apiRequest(`/api/students/${studentId}/stage`, {
        method: 'PATCH',
        body: { stage: nextStage },
      });
      pushToast({ type: 'success', title: 'Lead Moved', message: `Pipeline updated & audit-logged.`, duration: 2500 });
      loadAll();
      triggerRefresh();
    } catch (err) {
      pushToast({
        type: err.code === 'MINOR_CONSENT_REQUIRED' ? 'warning' : 'danger',
        title: err.code === 'MINOR_CONSENT_REQUIRED' ? 'DPDP Minor Guard Blocked Move' : 'Move Failed',
        message: err.message,
      });
    }
  };

  return (
    <div className="relative flex-1 overflow-y-auto scroll-thin bg-[#F8FAFC] p-5 space-y-5">
      <SecurityWatermark />

      {/* SLA Breach Alerts Strip */}
      {slaBreaches.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>{slaBreaches.length} SLA Breach Alert(s):</strong> Follow-up overdue for{' '}
              {slaBreaches.slice(0, 3).map((b) => `${b.full_name} (${getSlaMeta(b.sla_due_at, b.stage).label})`).join(', ')}.
            </span>
          </div>
          <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
            Immediate Escalation
          </span>
        </div>
      )}

      {/* Interactive 5-Stage Kanban Board */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            5-Stage Admission Pipeline Board (Drag & Drop or Arrow Controls)
          </h2>
          <span className="text-[11px] text-slate-500">
            {loading ? 'Refreshing...' : 'Minor Guard enforced on Portal/DEB-ID & Enrolled'}
          </span>
        </div>
        <PipelineKanban columns={columns} onMoveStage={handleMoveStage} />
      </div>

      {/* Bottom Grid: Allocation Rules + Counsellor Performance Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <AllocationRulesPanel rules={rules} counsellors={counsellors} onRulesUpdated={loadAll} />

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Counsellor Performance Metrics</h3>
          </div>
          <div className="h-72 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={counsellorPerf} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="assigned" name="Assigned Leads" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="progressed" name="Shortlisted+" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="touchpoints" name="Omnichannel Touchpoints" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
