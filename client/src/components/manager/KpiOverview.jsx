import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

const FUNNEL_COLORS = ['#94A3B8', '#6366F1', '#4F46E5', '#D97706', '#059669'];

export function KpiOverview({ kpis, funnel, channelVolume }) {
  const { isDark } = useTheme();
  if (!kpis) return null;

  const isTampered = kpis.auditChainValid === false;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    fontSize: 12,
    borderRadius: 10,
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  const cards = [
    { label: 'Active Leads', value: kpis.activeLeads, sub: `${kpis.totalLeads} total • ${kpis.enrolledLeads} enrolled`, dot: 'bg-indigo-500' },
    { label: 'Conversion Rate', value: `${kpis.conversionRate}%`, sub: `${kpis.slaBreaches} SLA breach(es) open`, dot: kpis.slaBreaches > 0 ? 'bg-amber-500' : 'bg-emerald-500' },
    {
      label: 'DPDP Compliance',
      value: `${kpis.complianceScore}%`,
      sub: isTampered ? `Tamper at Seq #${kpis.auditBrokenAtSeq} (−50 pts)` : `${kpis.minorsPending} minor(s) awaiting consent`,
      dot: isTampered ? 'bg-red-500' : 'bg-emerald-500',
      alert: isTampered,
    },
    { label: 'Blocked Exfiltration', value: kpis.blockedExports, sub: `${kpis.unauthorizedAttempts} unauthorized blocked`, dot: kpis.blockedExports > 0 ? 'bg-red-500' : 'bg-slate-300' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-xl border p-4 sm:p-5 shadow-card transition ${
              c.alert
                ? 'border-red-300 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30'
                : 'border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
              <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
            </div>
            <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${c.alert ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
              {c.value}
            </p>
            <p className={`mt-1.5 text-[11px] ${c.alert ? 'text-red-600 dark:text-red-400 font-medium' : 'text-slate-400 dark:text-slate-500'}`}>
              {c.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-card dark:border-slate-800 dark:bg-[#111827] min-w-0">
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 mb-4">Conversion Funnel</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnel} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={104} tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Leads" radius={[0, 4, 4, 0]} barSize={20}>
                  {(funnel || []).map((_, idx) => <Cell key={idx} fill={FUNNEL_COLORS[idx % FUNNEL_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-card dark:border-slate-800 dark:bg-[#111827] min-w-0">
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 mb-4">7-Channel Gateway Volume</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channelVolume} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="channel" tick={{ fontSize: 10, fill: tickColor }} axisLine={{ stroke: gridColor }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Events" fill="#6366F1" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
