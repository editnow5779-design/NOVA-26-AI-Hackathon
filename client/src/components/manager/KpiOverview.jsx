import React from 'react';
import { Users, ShieldCheck, ShieldAlert, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';

const FUNNEL_COLORS = ['#64748B', '#4F46E5', '#0284C7', '#D97706', '#059669'];

export function KpiOverview({ kpis, funnel, channelVolume }) {
  if (!kpis) return null;

  const cards = [
    {
      label: 'Active Leads',
      value: kpis.activeLeads,
      sub: `${kpis.totalLeads} total • ${kpis.enrolledLeads} enrolled`,
      icon: Users,
      tone: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Conversion Rate',
      value: `${kpis.conversionRate}%`,
      sub: `${kpis.slaBreaches} SLA breach(es) open`,
      icon: TrendingUp,
      tone: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'DPDP Compliance Score',
      value: `${kpis.complianceScore}%`,
      sub:
        kpis.auditChainValid === false
          ? `AUDIT TAMPER at Seq #${kpis.auditBrokenAtSeq} (−50 pts)`
          : `${kpis.minorsPending} minor(s) awaiting consent`,
      icon: kpis.auditChainValid === false ? ShieldAlert : ShieldCheck,
      tone: kpis.auditChainValid === false ? 'text-red-600 bg-red-50' : 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Blocked Exfiltration',
      value: kpis.blockedExports,
      sub: `${kpis.unauthorizedAttempts} unauthorized access blocked`,
      icon: ShieldAlert,
      tone: 'text-red-600 bg-red-50',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c.label}</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">{c.value}</p>
                </div>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Admission Conversion Funnel</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnel} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="label" width={120} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10 }} />
                <Bar dataKey="count" name="Leads" radius={[0, 6, 6, 0]}>
                  {(funnel || []).map((_, idx) => (
                    <Cell key={idx} fill={FUNNEL_COLORS[idx % FUNNEL_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Unified Gateway — 7-Channel Volume</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channelVolume} margin={{ top: 4, right: 12, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="channel" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10 }} />
                <Bar dataKey="count" name="Events" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
