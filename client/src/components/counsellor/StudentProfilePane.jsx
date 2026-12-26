import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  CheckSquare,
  Square,
  FileCheck2,
  MapPin,
  UserCheck,
  BadgeCheck,
} from 'lucide-react';
import { STAGES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

const CHECKLIST_ITEMS = [
  { key: 'ugc_shortlist', label: 'UGC-DEB University Shortlisted' },
  { key: 'abc_id', label: 'DigiLocker ABC ID Created' },
  { key: 'deb_id', label: 'Official DEB-ID Generated' },
  { key: 'academic_docs', label: '10th / 12th / Grad Marksheets' },
  { key: 'photo_id', label: 'Photo & Masked Aadhaar KYC' },
  { key: 'fee_emi_ack', label: 'Fee & Zero-Cost EMI Acknowledged' },
];

export function StudentProfilePane({ student, onStudentUpdated, onOpenConsentModal }) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [debIdInput, setDebIdInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDebIdInput(student?.deb_id_number || '');
  }, [student?.id, student?.deb_id_number]);

  if (!student) {
    return (
      <aside className="hidden lg:flex w-80 shrink-0 items-center justify-center border-l border-slate-200 bg-white text-xs text-slate-400">
        Profile details appear here
      </aside>
    );
  }

  const isMinorPending = student.is_minor && student.parental_consent_status !== 'verified';
  const checklist = student.doc_checklist || {};
  const completedCount = CHECKLIST_ITEMS.filter((i) => checklist[i.key]).length;

  const handleStageChange = async (nextStage) => {
    if (nextStage === student.stage) return;
    setSaving(true);
    try {
      const res = await apiRequest(`/api/students/${student.id}/stage`, {
        method: 'PATCH',
        body: { stage: nextStage },
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'success',
        title: 'Pipeline Stage Updated',
        message: `${student.full_name} moved to ${STAGES.find((s) => s.id === nextStage)?.label}.`,
        duration: 2800,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({
        type: err.code === 'MINOR_CONSENT_REQUIRED' ? 'warning' : 'danger',
        title: err.code === 'MINOR_CONSENT_REQUIRED' ? 'DPDP Minor Guard' : 'Update Blocked',
        message: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleCheckItem = async (key) => {
    const nextChecklist = { ...checklist, [key]: !checklist[key] };
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: { doc_checklist: nextChecklist },
      });
      onStudentUpdated(res.student);
    } catch (err) {
      pushToast({ type: 'danger', title: 'Checklist Error', message: err.message });
    }
  };

  const toggleUgcVerified = async () => {
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: { ugc_deb_verified: !student.ugc_deb_verified, deb_id_number: debIdInput },
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'success',
        title: 'UGC-DEB Verification Updated',
        duration: 2500,
      });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update Error', message: err.message });
    }
  };

  const saveDebId = async () => {
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: { deb_id_number: debIdInput },
      });
      onStudentUpdated(res.student);
      pushToast({ type: 'success', title: 'DEB-ID Saved', duration: 2500 });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Save Error', message: err.message });
    }
  };

  return (
    <aside className="hidden lg:flex w-80 xl:w-[340px] shrink-0 flex-col overflow-y-auto scroll-thin border-l border-slate-200 bg-white p-4 space-y-4">
      {/* Masked Student Identity Card (copy/context-menu blocked) */}
      <div
        className="pii-protected rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
        onCopy={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{student.full_name}</h3>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="h-3 w-3" /> {student.city}, {student.state} • Age {student.age}
            </p>
          </div>
          <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
            {student.language}
          </span>
        </div>

        <div className="space-y-1.5 rounded-lg bg-white border border-slate-200 p-2.5 text-[11px] font-mono">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Token</span>
            <span className="font-semibold text-indigo-700">{student.contact_token}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Phone</span>
            <span className="text-slate-800 inline-flex items-center gap-1">
              <Lock className="h-2.5 w-2.5 text-emerald-600" />
              {student.phone_masked}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Email</span>
            <span className="text-slate-800 truncate max-w-[165px]">{student.email_masked}</span>
          </div>
        </div>
        <p className="text-[9px] text-slate-400 text-center">
          Copy, selection & print disabled under DPDP Zero Data Leakage Policy
        </p>
      </div>

      {/* DPDP Consent & Under-18 Minor Guard */}
      <div
        className={`rounded-xl border p-3.5 space-y-2 ${
          isMinorPending
            ? 'border-amber-300 bg-amber-50'
            : 'border-emerald-200 bg-emerald-50/70'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
              isMinorPending ? 'text-amber-900' : 'text-emerald-900'
            }`}
          >
            {isMinorPending ? (
              <ShieldAlert className="h-4 w-4 text-amber-600" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            )}
            {isMinorPending
              ? 'Minor — Parental Consent Req.'
              : student.is_minor
              ? 'Parental Consent Verified'
              : 'DPDP Consent Active'}
          </span>
        </div>

        {isMinorPending ? (
          <>
            <p className="text-[11px] text-amber-800 leading-snug">
              Class 12 applicant under age 18. Outbound messaging, calls, and portal application are blocked by server policy.
            </p>
            <button
              onClick={onOpenConsentModal}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Verify Parental Consent
            </button>
          </>
        ) : student.is_minor ? (
          <div className="text-[11px] text-emerald-800 space-y-0.5 pii-protected">
            <div>Guardian: <strong>{student.guardian_name}</strong> ({student.guardian_relation})</div>
            <div className="font-mono text-[10px]">Contact: {student.guardian_phone_masked}</div>
            <div className="text-[10px] text-emerald-700">{student.guardian_consent_method}</div>
          </div>
        ) : (
          <div className="text-[11px] text-emerald-800">
            Notice accepted via <strong>{student.dpdp_consent_source || 'Enquiry Form'}</strong>. Safe for outreach.
          </div>
        )}
      </div>

      {/* Interactive 5-Stage Pipeline Selector */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Admission Pipeline Stage
        </h4>
        <div className="space-y-1">
          {STAGES.map((st, idx) => {
            const active = student.stage === st.id;
            return (
              <button
                key={st.id}
                disabled={saving}
                onClick={() => handleStageChange(st.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                    active ? 'bg-white text-indigo-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="truncate">{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* UGC-DEB Verification & DEB-ID Checklist */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <FileCheck2 className="h-4 w-4 text-indigo-600" />
            UGC-DEB & DEB-ID
          </span>
          <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
            {completedCount}/{CHECKLIST_ITEMS.length}
          </span>
        </div>

        <button
          onClick={toggleUgcVerified}
          className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
            student.ugc_deb_verified
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5" />
            UGC-DEB Entitled Check
          </span>
          <span className="text-[10px]">{student.ugc_deb_verified ? 'Verified' : 'Mark'}</span>
        </button>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={debIdInput}
            onChange={(e) => setDebIdInput(e.target.value)}
            placeholder="DEB-2026-XXXXX"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-mono focus:border-indigo-500 focus:outline-none"
          />
          <button
            onClick={saveDebId}
            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
          >
            Save
          </button>
        </div>

        <div className="space-y-1.5 pt-1">
          {CHECKLIST_ITEMS.map((item) => {
            const done = Boolean(checklist[item.key]);
            return (
              <button
                key={item.key}
                onClick={() => toggleCheckItem(item.key)}
                className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[11px] hover:bg-white transition"
              >
                {done ? (
                  <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Square className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                )}
                <span className={done ? 'text-slate-800 font-medium line-through decoration-slate-300' : 'text-slate-600'}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
