import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  GraduationCap,
  BadgeCheck,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { UNIVERSITY_CATALOG, COURSES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function StudentPortalModal({ open, onClose }) {
  const { pushToast, triggerRefresh, jumpToStudent, isAuthenticated } = useSecurity();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('ALL'); // ALL | PG | UG
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [selectedUni, setSelectedUni] = useState(null);

  // Encrypted callback form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('Online MBA');
  const [language, setLanguage] = useState('EN');
  const [age, setAge] = useState(24);
  const [dpdpConsent, setDpdpConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const filteredUnis = useMemo(() => {
    const q = search.trim().toLowerCase();
    return UNIVERSITY_CATALOG.filter((u) => {
      if (level !== 'ALL' && !u.level.includes(level)) return false;
      if (courseFilter !== 'ALL' && !u.courses.includes(courseFilter)) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.highlight.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, level, courseFilter]);

  if (!open) return null;

  const handleOpenCallback = (uni) => {
    setSelectedUni(uni);
    setCourse(
      courseFilter !== 'ALL' && uni.courses.includes(courseFilter)
        ? courseFilter
        : uni.courses[0]
    );
    setResult(null);
  };

  const handleCallbackSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    try {
      const res = await apiRequest('/api/simulator/enquiry', {
        method: 'POST',
        skipAuth: true,
        body: {
          full_name: fullName,
          phone,
          email,
          course_interest: course,
          language,
          age: Number(age),
          source: 'Website',
          dpdp_consent: dpdpConsent,
          message: `Callback requested for ${selectedUni?.name || 'UGC-DEB Online University'} — ${course}.`,
        },
      });
      setResult(res);
      pushToast({
        type: res.deduplicated ? 'warning' : 'success',
        title: res.deduplicated
          ? 'Duplicate merged via blind index'
          : 'Callback submitted & encrypted',
        message: `${res.student.full_name} → ${res.student.assigned_counsellor_name || 'Admission Desk'}`,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Submission error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="dpdp-print-hide fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-elevated dark:border-slate-800 dark:bg-[#0B0F19]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Portal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 py-4 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  Compare UGC-DEB Online Universities
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900/60 dark:text-emerald-300">
                  <BadgeCheck className="h-3 w-3" /> DEB-ID Entitled
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Public Student Discovery Portal • Callbacks encrypt directly into EduCRM (AES-256-GCM)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student portal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white/80 px-4 sm:px-6 py-3 dark:border-slate-800 dark:bg-[#0E1422]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search university or feature..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 focus:outline-none"
            />
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-[#182132]">
            {['ALL', 'PG', 'UG'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  level === lvl
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-[#111827] dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {lvl === 'ALL' ? 'All' : lvl}
              </button>
            ))}
          </div>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200"
          >
            <option value="ALL">All Programs</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto scroll-thin p-4 sm:p-6">
          {!selectedUni ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUnis.map((uni) => (
                <div
                  key={uni.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-card hover:border-indigo-300 transition dark:border-slate-800 dark:bg-[#111827] dark:hover:border-indigo-500/60"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <h3 className="text-[13px] font-bold leading-tight text-slate-900 dark:text-white">
                          {uni.name}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        NAAC {uni.naac}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {uni.highlight}
                    </p>

                    <div className="flex flex-wrap gap-1">
                      {uni.courses.slice(0, 4).map((c) => (
                        <span
                          key={c}
                          className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300"
                        >
                          {c}
                        </span>
                      ))}
                      {uni.courses.length > 4 && (
                        <span className="text-[10px] text-slate-400 px-1 py-0.5">
                          +{uni.courses.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">Semester Fee</div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {uni.feePerSem}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">EMI from</div>
                        <div className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {uni.emiPerMonth}/mo
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenCallback(uni)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                    >
                      Request Encrypted Callback
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {filteredUnis.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-slate-400">
                  No universities match your current filter.
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-card dark:border-slate-800 dark:bg-[#111827] space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Protected Callback Request
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedUni.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUni(null);
                    setResult(null);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  ← Back
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Your mobile number is encrypted instantly with AES-256-GCM. Counsellors never see your raw number.
                </span>
              </div>

              <form onSubmit={handleCallbackSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Priya Deshmukh"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mobile (+91)
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9811223344"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min={14}
                      max={65}
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs tabular-nums dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@example.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Program
                    </label>
                    <select
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                    >
                      {selectedUni.courses.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Preferred Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"
                    >
                      <option value="EN">English (EN)</option>
                      <option value="HI">Hindi (HI)</option>
                    </select>
                  </div>
                </div>

                {Number(age) < 18 && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Under 18 — DPDP Sec. 9 parental consent verification will be required.</span>
                  </div>
                )}

                <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 cursor-pointer dark:border-slate-700 dark:bg-[#182132]">
                  <input
                    type="checkbox"
                    checked={dpdpConsent}
                    onChange={(e) => setDpdpConsent(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 rounded text-indigo-600"
                  />
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    I give explicit DPDP Act 2023 consent for encrypted admission counselling regarding {selectedUni.name}.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || !dpdpConsent}
                  className="w-full min-h-[42px] rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting ? 'Encrypting & Routing...' : 'Submit Callback Request'}
                </button>
              </form>

              {result && (
                <div
                  className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                    result.deduplicated
                      ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{result.message}</span>
                  </div>
                  <div className="font-mono text-[10px] opacity-80">
                    Token: {result.student.contact_token} • {result.student.phone_masked}
                  </div>
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => {
                        jumpToStudent(result.student.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-emerald-800"
                    >
                      Open in CRM Desk →
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
