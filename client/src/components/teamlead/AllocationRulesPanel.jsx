import React, { useState } from 'react';
import { Sliders, Play, CheckCircle2 } from 'lucide-react';
import { COURSES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function AllocationRulesPanel({ rules, counsellors, onRulesUpdated }) {
  const { pushToast } = useSecurity();
  const [testCourse, setTestCourse] = useState('Online MBA');
  const [testLang, setTestLang] = useState('HI');
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  if (!rules) return null;

  const toggleRule = async (key) => {
    const next = {
      round_robin_enabled: rules.round_robin_enabled,
      language_match_enabled: rules.language_match_enabled,
      course_specialization_enabled: rules.course_specialization_enabled,
      [key]: !rules[key],
    };
    try {
      await apiRequest('/api/allocation/rules', { method: 'PUT', body: next });
      onRulesUpdated();
      pushToast({ type: 'success', title: 'Allocation rule updated', message: 'Audit-logged cleanly.', duration: 2200 });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update failed', message: err.message });
    }
  };

  const runDryTest = async () => {
    setTesting(true);
    try {
      const res = await apiRequest('/api/allocation/test', { method: 'POST', body: { course_interest: testCourse, language: testLang } });
      setTestResult(res);
    } catch (err) {
      pushToast({ type: 'danger', title: 'Test failed', message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const ruleItems = [
    { key: 'round_robin_enabled', title: 'Round-robin distribution', desc: 'Evenly rotates new leads across matching counsellors.' },
    { key: 'language_match_enabled', title: 'Language match (EN / HI)', desc: 'Matches applicant language preference to counsellor fluency.' },
    { key: 'course_specialization_enabled', title: 'Course specialization (PG / UG)', desc: 'Routes MBA/MCA to PG specialists and BBA/BCA to UG desks.' },
  ];

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-card dark:border-slate-800 dark:bg-[#111827] space-y-5 min-w-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-500" />
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Auto-Allocation Rules</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {ruleItems.map((item) => {
          const enabled = Boolean(rules[item.key]);
          return (
            <div key={item.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{item.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</div>
              </div>
              <button
                onClick={() => toggleRule(item.key)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition ${enabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`}
                aria-label={`Toggle ${item.title}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition ${enabled ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#182132] space-y-2.5">
        <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Dry-run routing simulator</div>
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
          <select value={testCourse} onChange={(e) => setTestCourse(e.target.value)} className="w-full sm:w-auto rounded-md border border-slate-200 bg-white px-2.5 py-2 sm:py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200">
            {COURSES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={testLang} onChange={(e) => setTestLang(e.target.value)} className="w-full sm:w-auto rounded-md border border-slate-200 bg-white px-2.5 py-2 sm:py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200">
            <option value="EN">English (EN)</option>
            <option value="HI">Hindi (HI)</option>
          </select>
          <button onClick={runDryTest} disabled={testing} className="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-md bg-indigo-600 px-3 py-2 sm:py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
            <Play className="h-3 w-3" /> Test route
          </button>
        </div>

        {testResult && (
          <div className="rounded-md border border-slate-200 bg-white p-2.5 text-[11px] dark:border-slate-700 dark:bg-[#111827] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {testResult.counsellor?.name} ({testResult.counsellor?.branch})
            </div>
            <ul className="list-disc pl-4 text-slate-500 dark:text-slate-400 space-y-0.5">
              {testResult.rationale?.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {counsellors.map((c) => (
          <div key={c.id} className="rounded-lg border border-slate-200/80 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-[#182132]">
            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{c.name}</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">{c.languages.join('/')} • {c.open_leads} open</div>
          </div>
        ))}
      </div>
    </div>
  );
}
