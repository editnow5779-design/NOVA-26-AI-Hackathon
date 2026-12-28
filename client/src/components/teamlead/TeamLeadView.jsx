import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { SecurityWatermark } from '../layout/SecurityWatermark.jsx';
import { PipelineKanban } from './PipelineKanban.jsx';
import { AllocationRulesPanel } from './AllocationRulesPanel.jsx';
import { getSlaMeta } from '../../lib/formatters.js';
import { STAGES } from '../../lib/constants.js';
import { recordKanbanMove } from '../../lib/sessionSync.js';

export function TeamLeadView() {
  const { refreshTick, lockout, pushToast, triggerRefresh } = useSecurity();
  const { isDark } = useTheme();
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
    } catch {} finally { setLoading(false); }
  }, [lockout]);

  useEffect(() => { loadAll(); }, [loadAll, refreshTick]);

  const handleMoveStage = async (studentId, nextStage, targetIndex = 0) => {
    // Locate current card & compute exact optimistic target snapshot
    let movedCard = null;
    let sourceStage = null;
    const prevColumns = columns;

    for (const st of STAGES) {
      const found = (columns[st.id] || []).find((c) => c.id === studentId);
      if (found) {
        movedCard = found;
        sourceStage = st.id;
        break;
      }
    }
    if (!movedCard) return;

    // Client-side Minor Guard check before optimistic cross-stage move
    const isMinorPending = movedCard.is_minor && movedCard.parental_consent_status !== 'verified';
    if (
      isMinorPending &&
      sourceStage !== nextStage &&
      (nextStage === 'portal_applied_deb_id' || nextStage === 'enrolled')
    ) {
      pushToast({
        type: 'warning',
        title: 'DPDP Minor Guard',
        message: `Verify parental consent before moving ${movedCard.full_name} to this stage.`,
      });
      return;
    }

    // Build exact next columns with adjusted index when reordering within same column
    const nextColumns = {};
    let insertIdx = Math.max(0, targetIndex);
    if (sourceStage === nextStage) {
      const oldIdx = (columns[sourceStage] || []).findIndex((c) => c.id === studentId);
      if (oldIdx !== -1 && oldIdx < targetIndex) {
        insertIdx = Math.max(0, targetIndex - 1);
      }
    }

    for (const st of STAGES) {
      const list = (columns[st.id] || []).filter((c) => c.id !== studentId);
      if (st.id === nextStage) {
        const clamped = Math.max(0, Math.min(insertIdx, list.length));
        list.splice(clamped, 0, {
          ...movedCard,
          stage: nextStage,
          stage_updated_at: new Date().toISOString(),
        });
      }
      nextColumns[st.id] = list;
    }

    // 1. Optimistic immediate update + persist exact order in sessionSync
    setColumns(nextColumns);
    recordKanbanMove(studentId, nextStage, insertIdx, nextColumns);

    // Pure same-column reorder: persisted cleanly in sessionSync without unnecessary backend PATCH
    if (sourceStage === nextStage) {
      return;
    }

    // 2. Persist stage transition to backend
    try {
      await apiRequest(`/api/students/${studentId}/stage`, {
        method: 'PATCH',
        body: { stage: nextStage, stage_updated_at: new Date().toISOString() },
      });
      pushToast({
        type: 'success',
        title: 'Stage updated',
        message: `${movedCard.full_name} → ${STAGES.find((s) => s.id === nextStage)?.short}`,
        duration: 2200,
      });
      triggerRefresh();
    } catch (err) {
      // Revert ONLY on genuine policy/security denial (403)
      if (err.status === 403) {
        const revertIdx = Math.max(0, (prevColumns[sourceStage] || []).findIndex((c) => c.id === studentId));
        recordKanbanMove(studentId, sourceStage, revertIdx, prevColumns);
        setColumns(prevColumns);
        pushToast({
          type: err.code === 'MINOR_CONSENT_REQUIRED' ? 'warning' : 'danger',
          title: err.code === 'MINOR_CONSENT_REQUIRED' ? 'DPDP Minor Guard' : 'Move blocked',
          message: err.message,
        });
      }
    }
  };

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    fontSize: 12,
    borderRadius: 10,
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  return (
    <div className="relative flex-1 overflow-y-auto overflow-x-hidden scroll-thin bg-[#F1F5F9] dark:bg-[#0B0F19] p-3 sm:p-6 space-y-5 sm:space-y-6">
      <SecurityWatermark />

      {slaBreaches.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>{slaBreaches.length} overdue SLA:</strong>{' '}
              {slaBreaches.slice(0, 3).map((b) => `${b.full_name} (${getSlaMeta(b.sla_due_at, b.stage).label})`).join(', ')}
            </span>
          </div>
          <span className="text-[10px] font-semibold">Escalated</span>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Admission Pipeline</h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {loading ? 'Refreshing...' : 'Swipe columns on mobile • Drag or arrows • Minor Guard enforced'}
          </span>
        </div>
        <PipelineKanban columns={columns} onMoveStage={handleMoveStage} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <AllocationRulesPanel rules={rules} counsellors={counsellors} onRulesUpdated={loadAll} />

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-card dark:border-slate-800 dark:bg-[#111827] flex flex-col min-w-0">
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 mb-4">Counsellor Performance</h3>
          <div className="h-72 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={counsellorPerf} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: tickColor }} axisLine={{ stroke: gridColor }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: tickColor }} />
                <Bar dataKey="assigned" name="Assigned" fill={isDark ? '#475569' : '#CBD5E1'} radius={[4, 4, 0, 0]} />
                <Bar dataKey="progressed" name="Shortlisted+" fill="#6366F1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="touchpoints" name="Touchpoints" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
