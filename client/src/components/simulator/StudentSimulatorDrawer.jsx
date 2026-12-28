import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, Send, Smartphone, GraduationCap, RotateCcw } from 'lucide-react';
import { COURSES, SOURCES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function StudentSimulatorDrawer() {
  const {
    studentDrawerOpen,
    setStudentDrawerOpen,
    setStudentPortalOpen,
    resetDemoSync,
    pushToast,
    triggerRefresh,
  } = useSecurity();
  const [tab, setTab] = useState('enquiry');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('Online MBA');
  const [language, setLanguage] = useState('EN');
  const [age, setAge] = useState(25);
  const [source, setSource] = useState('Website');
  const [dpdpConsent, setDpdpConsent] = useState(true);
  const [enquiryResult, setEnquiryResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [students, setStudents] = useState([]);
  const [targetStudentId, setTargetStudentId] = useState('');
  const [inboundChannel, setInboundChannel] = useState('whatsapp');
  const [inboundBody, setInboundBody] = useState('');
  const [phoneHistory, setPhoneHistory] = useState([]);

  useEffect(() => {
    if (!studentDrawerOpen) return;
    apiRequest('/api/simulator/students', { suppressLockout: true })
      .then((res) => {
        setStudents(res.students || []);
        if (!targetStudentId && res.students?.length) setTargetStudentId(res.students[0].id);
      })
      .catch(() => setStudents([]));
  }, [studentDrawerOpen, targetStudentId]);

  if (!studentDrawerOpen) return null;

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setEnquiryResult(null);
    try {
      const res = await apiRequest('/api/simulator/enquiry', {
        method: 'POST',
        skipAuth: true,
        body: { full_name: fullName, phone, email, course_interest: course, language, age: Number(age), source, dpdp_consent: dpdpConsent },
      });
      setEnquiryResult(res);
      pushToast({ type: res.deduplicated ? 'warning' : 'success', title: res.deduplicated ? 'Duplicate merged via blind index' : 'New lead captured & allocated', message: `${res.student.full_name} → ${res.student.assigned_counsellor_name || 'Desk'}` });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Enquiry error', message: err.message });
    } finally { setSubmitting(false); }
  };

  const handleInboundSubmit = async (e) => {
    e.preventDefault();
    if (!inboundBody.trim() || !targetStudentId) return;
    const text = inboundBody.trim();
    setSubmitting(true);
    try {
      await apiRequest('/api/simulator/inbound', { method: 'POST', skipAuth: true, body: { student_id: targetStudentId, channel: inboundChannel, body: text } });
      setPhoneHistory((prev) => [
        ...prev.slice(-6),
        { id: Date.now(), channel: inboundChannel, text, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) },
      ]);
      setInboundBody('');
      pushToast({ type: 'success', title: `Inbound ${inboundChannel === 'whatsapp' ? 'WhatsApp' : 'Web Chat'} pushed`, message: 'Delivered live into timeline.' });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Inbound failed', message: err.message });
    } finally { setSubmitting(false); }
  };

  return (
    <div className="dpdp-print-hide fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]" onClick={() => setStudentDrawerOpen(false)}>
      <div className="flex h-[100dvh] w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-elevated dark:border-slate-800 dark:bg-[#111827]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Student Simulator</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">External public ingress • Zero raw PII leaked</p>
          </div>
          <button type="button" onClick={() => setStudentDrawerOpen(false)} aria-label="Close Student Simulator" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex gap-5 border-b border-slate-200 px-5 pt-2 dark:border-slate-800">
          {[{ id: 'enquiry', label: 'New Enquiry' }, { id: 'inbound', label: 'Inbound Chat / WA' }].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`border-b-2 pb-2.5 text-xs font-medium transition ${tab === t.id ? 'border-indigo-600 text-slate-950 font-semibold dark:border-indigo-400 dark:text-white' : 'border-transparent text-slate-500 dark:text-slate-400'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin p-5">
          {tab === 'enquiry' ? (
            <form onSubmit={handleEnquirySubmit} className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-[#182132] dark:text-slate-300">
                Try existing phone <span className="font-mono font-semibold text-slate-900 dark:text-white">9820144321</span> for HMAC dedup, or age &lt; 18 for DPDP Minor Guard.
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g., Rahul Verma" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Mobile (+91)</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9811223344" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Age</label>
                  <input type="number" min={14} max={65} required value={age} onChange={(e) => setAge(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs tabular-nums dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Email (optional)</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rahul@gmail.com" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Course</label>
                  <select value={course} onChange={(e) => setCourse(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100">{COURSES.map((c) => <option key={c}>{c}</option>)}</select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Language</label>
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100"><option value="EN">English (EN)</option><option value="HI">Hindi (HI)</option></select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Source</label>
                <select value={source} onChange={(e) => setSource(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
              </div>
              {Number(age) < 18 && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>Under 18 — flagged for Verifiable Parental Consent.</span>
                </div>
              )}
              <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 cursor-pointer dark:border-slate-800 dark:bg-[#182132]">
                <input type="checkbox" checked={dpdpConsent} onChange={(e) => setDpdpConsent(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 rounded text-indigo-600" />
                <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">I consent to encrypted processing of my admission details under the DPDP Act, 2023.</span>
              </label>
              <button type="submit" disabled={submitting || !dpdpConsent} className="w-full rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{submitting ? 'Encrypting & allocating...' : 'Submit enquiry'}</button>
              {enquiryResult && (
                <div className={`rounded-lg border p-3 text-xs space-y-1.5 ${enquiryResult.deduplicated ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200' : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'}`}>
                  <div className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" />{enquiryResult.message}</div>
                  <div className="font-mono text-[10px] opacity-80">Token: {enquiryResult.student.contact_token} • {enquiryResult.student.phone_masked}</div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleInboundSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Simulate Student Device</label>
                <select value={targetStudentId} onChange={(e) => { setTargetStudentId(e.target.value); setPhoneHistory([]); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100">
                  {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} — {s.course_interest} ({s.phone_masked})</option>)}
                </select>
              </div>

              {/* Dual-Pane Student Phone Preview */}
              <div className="mx-auto rounded-[1.75rem] border-[5px] border-slate-900 bg-slate-900 shadow-lg overflow-hidden dark:border-slate-700">
                <div className="flex items-center justify-between bg-emerald-700 px-4 py-2 text-white">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>{inboundChannel === 'whatsapp' ? 'EduCRM Official WA' : 'EduCRM Live Chat'}</span>
                  </div>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                </div>
                <div className="bg-[#ECE5DD] dark:bg-[#0B141A] p-3 min-h-[140px] max-h-[190px] overflow-y-auto scroll-thin space-y-2">
                  <div className="max-w-[85%] rounded-lg rounded-tl-none bg-white dark:bg-[#202C33] px-2.5 py-1.5 text-[11px] text-slate-800 dark:text-slate-100 shadow-sm">
                    Hi! Reply here anytime about UGC-DEB programs, fees, or DEB-ID guidance.
                  </div>
                  {phoneHistory.map((m) => (
                    <div key={m.id} className="ml-auto max-w-[85%] rounded-lg rounded-tr-none bg-[#DCF8C6] dark:bg-[#005C4B] px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-white shadow-sm">
                      <div>{m.text}</div>
                      <div className="mt-0.5 text-right text-[9px] text-slate-500 dark:text-emerald-200/70">{m.time} ✓✓</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[{ id: 'whatsapp', label: 'WhatsApp' }, { id: 'web_chat', label: 'Web Chat' }].map((ch) => (
                  <button key={ch.id} type="button" onClick={() => setInboundChannel(ch.id)} className={`rounded-lg border py-1.5 text-xs font-semibold transition ${inboundChannel === ch.id ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>{ch.label}</button>
                ))}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {['What is the zero-cost EMI per month?', 'Is this UGC-DEB degree valid for govt jobs?', 'Please send the DEB-ID guide.'].map((q) => (
                    <button key={q} type="button" onClick={() => setInboundBody(q)} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300">{q}</button>
                  ))}
                </div>
                <textarea rows={2} required value={inboundBody} onChange={(e) => setInboundBody(e.target.value)} placeholder="Type message as student..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100" />
              </div>
              <button type="submit" disabled={submitting || !inboundBody.trim()} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><Send className="h-3.5 w-3.5" /> {submitting ? 'Sending...' : 'Send from Student Phone'}</button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-[#0E1422]">
          <button
            type="button"
            onClick={() => {
              setStudentDrawerOpen(false);
              setStudentPortalOpen(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <GraduationCap className="h-3.5 w-3.5" /> Compare Programs Portal
          </button>
          <button
            type="button"
            onClick={resetDemoSync}
            title="Clear session sync cache and reload from backend"
            className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> Reset Sync
          </button>
        </div>
      </div>
    </div>
  );
}
