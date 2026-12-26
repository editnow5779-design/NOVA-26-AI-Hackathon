import React, { useState, useMemo } from 'react';
import { IndianRupee, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { calculateSeatEconomics } from '../../lib/constants.js';
import { formatInr } from '../../lib/formatters.js';

export function CostCalculator() {
  const [seats, setSeats] = useState(50);

  const econ = useMemo(() => calculateSeatEconomics(seats), [seats]);

  const compareData = [
    { name: 'EduCRM Stack', perSeat: econ.perSeat, color: '#059669' },
    { name: 'Commercial SaaS', perSeat: econ.commercialSaas, color: '#DC2626' },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Interactive Cost-per-Counsellor Calculator (Open-Source + Direct APIs)
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Pre-loaded at 50 seats = <strong>₹160 / counsellor / month</strong> vs ₹2,500+ commercial SaaS.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-800 tabular-nums">
          <Sparkles className="h-3.5 w-3.5" />
          {econ.savingsPct}% Cheaper • {formatInr(econ.annualSavings)}/yr saved
        </div>
      </div>

      {/* Exact Savings Math Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-4 py-2 text-[11px] text-emerald-950 font-mono tabular-nums">
        <span>
          Monthly Savings ({seats} seats): <strong>{formatInr(econ.monthlySaas)}</strong> − <strong>{formatInr(econ.monthlyEdu)}</strong> = <strong>{formatInr(econ.monthlySavings)}/mo</strong>
        </span>
        <span>
          Annual: {formatInr(econ.monthlySavings)} × 12 = <strong className="text-emerald-800">{formatInr(econ.annualSavings)}/yr saved</strong>
        </span>
      </div>

      {/* Seat Slider */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-slate-700">Active Counsellor Seats</span>
          <span className="rounded-md bg-indigo-600 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
            {seats} seats
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={500}
          step={5}
          value={seats}
          onChange={(e) => setSeats(Number(e.target.value))}
          className="w-full accent-indigo-600 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400 mt-1 tabular-nums">
          <span>10</span>
          <span>50 (Hackathon Benchmark)</span>
          <span>150</span>
          <span>300</span>
          <span>500</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Line-Item Stack Table */}
        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-2">Stack Component</th>
                <th className="px-3.5 py-2">Production Tech</th>
                <th className="px-3.5 py-2 text-right">₹ / Seat / Mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {econ.items.map((item) => (
                <tr key={item.key}>
                  <td className="px-3.5 py-2 font-medium text-slate-800 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </td>
                  <td className="px-3.5 py-2 text-slate-500">{item.tech}</td>
                  <td className="px-3.5 py-2 text-right font-mono font-bold text-slate-900 tabular-nums">
                    {formatInr(item.cost)}
                  </td>
                </tr>
              ))}
              <tr className="bg-emerald-50 font-extrabold text-emerald-950">
                <td className="px-3.5 py-2.5" colSpan={2}>
                  Total EduCRM Cost ({seats} seats = {formatInr(econ.monthlyEdu)} / mo)
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono text-sm tabular-nums">
                  {formatInr(econ.perSeat)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Comparison Chart */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 p-4">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip formatter={(val) => `${formatInr(val)} / seat / mo`} contentStyle={{ fontSize: 12, borderRadius: 10 }} />
                <Bar dataKey="perSeat" name="₹ / seat / month" radius={[6, 6, 0, 0]} barSize={54}>
                  {compareData.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-center">
            <div className="rounded-lg bg-emerald-50 p-2.5">
              <div className="text-[10px] font-semibold text-emerald-700">EduCRM / Month</div>
              <div className="text-sm font-extrabold text-emerald-900 font-mono tabular-nums">
                {formatInr(econ.monthlyEdu)}
              </div>
            </div>
            <div className="rounded-lg bg-red-50 p-2.5">
              <div className="text-[10px] font-semibold text-red-700">Commercial SaaS / Mo</div>
              <div className="text-sm font-extrabold text-red-900 font-mono tabular-nums">
                {formatInr(econ.monthlySaas)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Oct 1, 2026 Meta India Pricing Footnote */}
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-[10px] leading-relaxed text-slate-600">
        <strong>Pricing Note (Oct 1, 2026 Meta India INR Rate Card):</strong> ₹0 platform fee, 1,000 free service replies/month, ₹0.115 per utility/service message, and free 72-hour Click-to-WhatsApp ad conversation windows. Infrastructure hosted in India (DigitalOcean BLR1 / AWS Lightsail Mumbai) for DPDP data-residency alignment.
      </p>
    </div>
  );
}
