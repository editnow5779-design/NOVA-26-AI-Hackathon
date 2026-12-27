import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { calculateSeatEconomics } from '../../lib/constants.js';
import { formatInr } from '../../lib/formatters.js';
import { useTheme } from '../../context/ThemeContext.jsx';

export function CostCalculator() {
  const { isDark } = useTheme();
  const [seats, setSeats] = useState(50);
  const econ = useMemo(() => calculateSeatEconomics(seats), [seats]);

  const compareData = [
    { name: 'EduCRM', perSeat: econ.perSeat, color: '#10B981' },
    { name: 'Commercial SaaS', perSeat: econ.commercialSaas, color: isDark ? '#475569' : '#CBD5E1' },
  ];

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
    <div className="rounded-xl border border-slate-200/90 bg-white shadow-card overflow-hidden dark:border-slate-800 dark:bg-[#111827]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Cost per Counsellor Calculator</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {formatInr(econ.perSeat)}/seat/mo at {seats} seats vs {formatInr(econ.commercialSaas)} commercial SaaS
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 tabular-nums dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {econ.savingsPct}% cheaper • {formatInr(econ.annualSavings)}/yr saved
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-600 font-mono tabular-nums dark:border-slate-800 dark:bg-[#182132] dark:text-slate-300">
          <span>{formatInr(econ.monthlySaas)} − {formatInr(econ.monthlyEdu)} = <strong className="text-slate-900 dark:text-white">{formatInr(econ.monthlySavings)}/mo</strong></span>
          <span>× 12 = <strong className="text-emerald-700 dark:text-emerald-400">{formatInr(econ.annualSavings)}/yr saved</strong></span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-600 dark:text-slate-300">Active counsellor seats</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">{seats} seats</span>
          </div>
          <input type="range" min={10} max={500} step={5} value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1 tabular-nums">
            <span>10</span><span>50 (Benchmark)</span><span>150</span><span>300</span><span>500</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 overflow-x-auto scroll-thin rounded-lg border border-slate-200/80 dark:border-slate-800">
            <table className="w-full min-w-[440px] text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#182132] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Component</th>
                  <th className="px-4 py-2.5">Stack (India Residency)</th>
                  <th className="px-4 py-2.5 text-right">₹ / Seat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {econ.items.map((item) => (
                  <tr key={item.key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">{item.label}</td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-[11px]">{item.tech}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatInr(item.cost)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200 dark:bg-[#182132] dark:text-white dark:border-slate-700">
                  <td className="px-4 py-3" colSpan={2}>Total EduCRM ({seats} seats = {formatInr(econ.monthlyEdu)}/mo)</td>
                  <td className="px-4 py-3 text-right font-mono text-sm text-emerald-700 dark:text-emerald-400 tabular-nums">{formatInr(econ.perSeat)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-slate-200/80 p-4 dark:border-slate-800 dark:bg-[#182132]/40">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }} axisLine={{ stroke: gridColor }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => `${formatInr(val)} / seat / mo`} contentStyle={tooltipStyle} />
                  <Bar dataKey="perSeat" name="₹ / seat / month" radius={[4, 4, 0, 0]} barSize={50}>
                    {compareData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-[10px] text-slate-400">EduCRM / mo</div>
                <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-0.5">{formatInr(econ.monthlyEdu)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Commercial / mo</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-300 font-mono tabular-nums mt-0.5">{formatInr(econ.monthlySaas)}</div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-[10px] leading-relaxed text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
          Pricing Note (Oct 1, 2026 Meta India INR Rate Card): ₹0 platform fee, 1,000 free service replies/month, ₹0.115 per utility/service message, and free 72-hour Click-to-WhatsApp ad conversation windows. Hosted in India (DigitalOcean BLR1 / AWS Lightsail Mumbai) for DPDP data-residency alignment.
        </p>
      </div>
    </div>
  );
}
