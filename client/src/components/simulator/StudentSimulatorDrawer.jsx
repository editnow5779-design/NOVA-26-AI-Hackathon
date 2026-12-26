import React, { useState, useEffect } from 'react';
import { X, Smartphone, UserPlus, MessageCircle, CheckCircle2, ShieldAlert, Send } from 'lucide-react';
import { COURSES, SOURCES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function StudentSimulatorDrawer() {
  const { studentDrawerOpen, setStudentDrawerOpen, pushToast, triggerRefresh } = useSecurity();
  const [tab, setTab] = useState('enquiry'); // enquiry | inbound

  // Tab A: New Enquiry State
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

  // Tab B: Inbound Message State
  const [students, setStudents] = useState([]);
  const [targetStudentId, setTargetStudentId] = useState('');
  const [inboundChannel, setInboundChannel] = useState('whatsapp');
  const [inboundBody, setInboundBody] = useState('');

  useEffect(() => {
    if (!studentDrawerOpen) return;
    apiRequest('/api/simulator/students', { suppressLockout: true })
      .then((res) => {
        setStudents(res.students || []);
        if (!targetStudentId && res.students?.length) {
          setTargetStudentId(res.students[0].id);
        }
      })
      .catch(() => {
        setStudents([]);
      });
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
        body: {
          full_name: fullName,
          phone,
          email,
          course_interest: course,
          language,
          age: Number(age),
          source,
          dpdp_consent: dpdpConsent,
        },
      });
      setEnquiryResult(res);
      pushToast({
        type: res.deduplicated ? 'warning' : 'success',
        title: res.deduplicated ? 'Duplicate Lead Merged!' : 'New Lead Captured & Allocated!',
        message: `${res.student.full_name} → ${res.student.assigned_counsellor_name || 'Counsellor Desk'}`,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Enquiry Error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInboundSubmit = async (e) => {
    e.preventDefault();
    if (!inboundBody.trim() || !targetStudentId) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/simulator/inbound', {
        method: 'POST',
        skipAuth: true,
        body: {
          student_id: targetStudentId,
          channel: inboundChannel,
          body: inboundBody.trim(),
        },
      });
      setInboundBody('');
      pushToast({
        type: 'success',
        title: `Inbound ${inboundChannel === 'whatsapp' ? 'WhatsApp' : 'Web Chat'} Delivered!`,
        message: 'Check the Counsellor timeline — synced live via the single gateway.',
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Inbound Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dpdp-print-hide fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Live Student Simulator</h3>
              <p className="text-[11px] text-slate-400">External public ingress • Zero raw PII leaked</p>
            </div>
          </div>
          <button
            onClick={() => setStudentDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 gap-1">
          <button
            onClick={() => setTab('enquiry')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'enquiry' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" /> New Enquiry
          </button>
          <button
            onClick={() => setTab('inbound')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'inbound' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" /> Inbound Chat/WA
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scroll-thin p-5">
          {tab === 'enquiry' ? (
            <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
              <div className="rounded-lg bg-indigo-50 border border-indigo-100 p-2.5 text-[11px] text-indigo-800">
                Try submitting an existing phone (<span className="font-mono font-bold">9820144321</span>) to test <strong>HMAC blind-index deduplication</strong>, or set Age &lt; 18 to trigger the <strong>DPDP Minor Guard</strong>!
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Rahul Verma"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile (+91)</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9811223344"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    min={14}
                    max={65}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@gmail.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course Interest</label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    {COURSES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    <option value="EN">English (EN)</option>
                    <option value="HI">Hindi (HI)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                >
                  {SOURCES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              {Number(age) < 18 && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>Age under 18 detected — applicant will be flagged for <strong>Verifiable Parental Consent</strong>.</span>
                </div>
              )}

              <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dpdpConsent}
                  onChange={(e) => setDpdpConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-indigo-600"
                />
                <span className="text-[11px] text-slate-700 leading-snug">
                  I consent to EduCRM processing my encrypted admission details strictly for higher-education counselling under the DPDP Act, 2023.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !dpdpConsent}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
              >
                {submitting ? 'Encrypting & Allocating...' : 'Submit Admission Enquiry'}
              </button>

              {enquiryResult && (
                <div
                  className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                    enquiryResult.deduplicated
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4" />
                    {enquiryResult.message}
                  </div>
                  <div className="font-mono text-[10px] space-y-0.5">
                    <div>Token: {enquiryResult.student.contact_token}</div>
                    <div>Masked Phone: {enquiryResult.student.phone_masked}</div>
                    <div>Assigned: {enquiryResult.student.assigned_counsellor_name}</div>
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleInboundSubmit} className="space-y-4">
              <p className="text-xs text-slate-600">
                Send a real-time inbound message as an existing student. It routes straight through the single gateway into the counsellor&apos;s timeline!
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Student</label>
                <select
                  value={targetStudentId}
                  onChange={(e) => setTargetStudentId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} — {s.course_interest} ({s.phone_masked})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Inbound Channel</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInboundChannel('whatsapp')}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      inboundChannel === 'whatsapp'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboundChannel('web_chat')}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      inboundChannel === 'web_chat'
                        ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Web Chat
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quick Student Prompts</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'What is the zero-cost EMI per month?',
                    'Is this degree valid for government jobs under UGC-DEB?',
                    'Can you send the DEB-ID registration guide?',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setInboundBody(q)}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-200"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={inboundBody}
                  onChange={(e) => setInboundBody(e.target.value)}
                  placeholder="Type student message..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !inboundBody.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending...' : 'Push Inbound Message to Timeline'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
