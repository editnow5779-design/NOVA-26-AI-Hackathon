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
      pushToast({
        type: 'success',
        title: 'Allocation Rule Updated',
        message: 'Change recorded in tamper-evident audit log.',
        duration: 2800,
      });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update Failed', message: err.message });
    }
  };

  const runDryTest = async () => {
    setTesting(true);
    try {
      const res = await apiRequest('/api/allocation/test', {
        method: 'POST',
        body: { course_interest: testCourse, language: testLang },
      });
      setTestResult(res);
    } catch (err) {
      pushToast({ type: 'danger', title: 'Rule Test Failed', message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const ruleItems = [
    {
      key: 'round_robin_enabled',
      title: 'Round-Robin Distribution',
      desc: 'Evenly rotates new leads across matching counsellors (fallback: lowest open load).',
    },
    {
      key: 'language_match_enabled',
      title: 'Language Match (EN / HI)',
      desc: 'Routes Hindi-preferring applicants directly to Hindi-speaking counsellors.',
    },
    {
      key: 'course_specialization_enabled',
      title: 'Course Specialization (PG / UG)',
      desc: 'Directs MBA/MCA to PG specialists and BBA/BCA/B.Com to UG desks.',
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Auto-Allocation Rules Engine</h3>
        </div>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          Live Routing Active
        </span>
      </div>

      <div className="space-y-2.5">
        {ruleItems.map((item) => {
          const enabled = Boolean(rules[item.key]);
          return (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{item.title}</div>
                <div className="text-[11px] text-slate-500">{item.desc}</div>
              </div>
              <button
                onClick={() => toggleRule(item.key)}
                className={`relative h-5 w-10 shrink-0 rounded-full transition ${
                  enabled ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
                aria-label={`Toggle ${item.title}`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                    enabled ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Rule Tester */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-2.5">
        <div className="text-[11px] font-bold text-indigo-900">Live Routing Dry-Run Tester</div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={testCourse}
            onChange={(e) => setTestCourse(e.target.value)}
            className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            {COURSES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={testLang}
            onChange={(e) => setTestLang(e.target.value)}
            className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="EN">English (EN)</option>
            <option value="HI">Hindi (HI)</option>
          </select>
          <button
            onClick={runDryTest}
            disabled={testing}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Play className="h-3 w-3" /> Test Route
          </button>
        </div>

        {testResult && (
          <div className="rounded-lg bg-white border border-indigo-200 p-2.5 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Assigned to: {testResult.counsellor?.name} ({testResult.counsellor?.branch})
            </div>
            <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
              {testResult.rationale?.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Counsellor Capacity Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        {counsellors.map((c) => (
          <div key={c.id} className="rounded-lg border border-slate-200 p-2.5 text-[11px]">
            <div className="font-bold text-slate-900 truncate">{c.name}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {c.languages.join('/')} • {c.open_leads} open / {c.total_assigned} total
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
