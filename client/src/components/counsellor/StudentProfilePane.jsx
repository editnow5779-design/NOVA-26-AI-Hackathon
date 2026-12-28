import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  Lock,
  CheckSquare,
  Square,
  UserCheck,
  BadgeCheck,
  X,
  Sparkles,
  ShieldAlert,
  RotateCcw,
  ArrowRight,
  Globe,
} from 'lucide-react';
import { STAGES } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

const CHECKLIST_ITEMS = [
  { key: 'ugc_shortlist', label: 'UGC-DEB shortlist confirmed' },
  { key: 'abc_id', label: 'DigiLocker ABC ID created' },
  { key: 'deb_id', label: 'Official DEB-ID generated' },
  { key: 'academic_docs', label: '10th / 12th / Grad marksheets' },
  { key: 'photo_id', label: 'Photo & masked Aadhaar KYC' },
  { key: 'fee_emi_ack', label: 'Fee & EMI acknowledged' },
];

const CONSENT_PURPOSES = [
  { key: 'counselling', label: 'Counselling calls & WA' },
  { key: 'fee_emi', label: 'Fee & EMI offers' },
  { key: 'program_updates', label: 'Program & batch updates' },
];

function AccordionSection({ title, meta, open, onToggle, children }) {
  return (
    <div className="border-b border-slate-200/80 dark:border-slate-800">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">{title}</span>
          {meta && <span className="text-[10px] text-slate-400 tabular-nums">{meta}</span>}
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth={1.75}
        />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

export function StudentProfilePane({
  student,
  insights,
  onStudentUpdated,
  onOpenConsentModal,
  onOpenWithdrawModal,
  onNextBestAction,
  drawerOpen = false,
  onCloseDrawer,
}) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [debIdInput, setDebIdInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingDeb, setSavingDeb] = useState(false);
  const [noticeLang, setNoticeLang] = useState('EN');
  const [showNotice, setShowNotice] = useState(false);
  const [sections, setSections] = useState({
    copilot: true,
    identity: true,
    dpdp: true,
    pipeline: true,
    checklist: true,
  });

  // Keep AI Co-Pilot, Identity & Masking, and DPDP Consent expanded whenever switching students
  useEffect(() => {
    setDebIdInput(student?.deb_id_number || '');
    if (student?.id) {
      setNoticeLang(student.language === 'HI' ? 'HI' : 'EN');
      setSections((prev) => ({ ...prev, copilot: true, identity: true, dpdp: true }));
    }
  }, [student?.id, student?.deb_id_number, student?.language]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onCloseDrawer?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [drawerOpen, onCloseDrawer]);

  if (!student) {
    return (
      <aside className="hidden xl:flex w-[316px] shrink-0 items-center justify-center border-l border-slate-200/90 bg-white text-xs text-slate-400 dark:border-slate-800 dark:bg-[#111827]">
        Inspector
      </aside>
    );
  }

  const toggleSection = (key) => setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const isMinorPending = student.is_minor && student.parental_consent_status !== 'verified';
  const consentWithdrawn = student.dpdp_consent_given === false;
  const checklist = student.doc_checklist || {};
  const completedCount = CHECKLIST_ITEMS.filter((i) => checklist[i.key]).length;
  const consentPrefs = student.consent_preferences || {
    counselling: true,
    fee_emi: true,
    program_updates: true,
  };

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
        title: 'Stage updated',
        message: `${student.full_name} → ${STAGES.find((s) => s.id === nextStage)?.label}`,
        duration: 2400,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({
        type: err.code === 'MINOR_CONSENT_REQUIRED' ? 'warning' : 'danger',
        title: err.code === 'MINOR_CONSENT_REQUIRED' ? 'DPDP Minor Guard' : 'Update blocked',
        message: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleCheckItem = async (key) => {
    const nextVal = !checklist[key];
    const nextChecklist = { ...checklist, [key]: nextVal };
    const payload = { doc_checklist: nextChecklist };
    if (key === 'ugc_shortlist') payload.ugc_deb_verified = nextVal;
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: payload,
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'success',
        title: `${CHECKLIST_ITEMS.find((i) => i.key === key)?.label || 'Checklist'} ${
          nextVal ? 'completed' : 'unchecked'
        }`,
        duration: 1800,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Checklist error', message: err.message });
    }
  };

  const toggleUgcVerified = async () => {
    const nextUgc = !student.ugc_deb_verified;
    const nextChecklist = { ...checklist, ugc_shortlist: nextUgc };
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: {
          ugc_deb_verified: nextUgc,
          deb_id_number: debIdInput.trim(),
          doc_checklist: nextChecklist,
        },
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'success',
        title: nextUgc ? 'UGC-DEB verified & shortlisted' : 'UGC-DEB verification cleared',
        duration: 2000,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Update error', message: err.message });
    }
  };

  const saveDebId = async () => {
    const cleanDeb = debIdInput.trim();
    const nextChecklist = { ...checklist, deb_id: Boolean(cleanDeb) };
    setSavingDeb(true);
    try {
      const res = await apiRequest(`/api/students/${student.id}/checklist`, {
        method: 'PATCH',
        body: { deb_id_number: cleanDeb, doc_checklist: nextChecklist },
      });
      onStudentUpdated(res.student);
      setDebIdInput(res.student.deb_id_number || '');
      pushToast({
        type: 'success',
        title: cleanDeb ? 'DEB-ID saved & checked off' : 'DEB-ID cleared',
        message: cleanDeb ? `${cleanDeb} synced to checklist.` : 'Official DEB-ID item unchecked.',
        duration: 2200,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Save error', message: err.message });
    } finally {
      setSavingDeb(false);
    }
  };

  const toggleConsentPref = async (key) => {
    if (consentWithdrawn) return;
    try {
      const res = await apiRequest(`/api/students/${student.id}/consent-preferences`, {
        method: 'PATCH',
        body: { [key]: !consentPrefs[key] },
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'info',
        title: 'Consent preference saved',
        message: 'Purpose-specific preference logged in SHA-256 audit chain.',
        duration: 2200,
      });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Preference update failed', message: err.message });
    }
  };

  const handleRestoreConsent = async () => {
    try {
      const res = await apiRequest(`/api/students/${student.id}/restore-consent`, {
        method: 'POST',
      });
      onStudentUpdated(res.student);
      pushToast({
        type: 'success',
        title: 'Fresh consent recorded',
        message: `Outreach unlocked for ${student.full_name}.`,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Restore failed', message: err.message });
    }
  };

  const scoreColor =
    !insights
      ? 'bg-slate-400'
      : insights.score >= 75
      ? 'bg-emerald-500'
      : insights.score >= 50
      ? 'bg-indigo-500'
      : insights.score > 0
      ? 'bg-amber-500'
      : 'bg-red-500';

  return (
    <>
      {drawerOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseDrawer}
          className="dpdp-print-hide fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-[1px] xl:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-[22rem] sm:w-96 shrink-0 flex-col overflow-y-auto scroll-thin border-l border-slate-200/90 bg-white shadow-elevated transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-[#111827] xl:static xl:z-auto xl:w-[316px] xl:max-w-none xl:translate-x-0 xl:shadow-none ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="xl:hidden flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 px-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
              {student.full_name}
            </div>
            <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
              AI Co-Pilot, DPDP & DEB-ID
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close student profile"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* AI Counsellor Co-Pilot Intelligence (Zero-PII) */}
        <AccordionSection
          title="AI Co-Pilot"
          meta={insights ? `${insights.score}/100` : 'Scoring…'}
          open={sections.copilot}
          onToggle={() => toggleSection('copilot')}
        >
          {!insights ? (
            <div className="space-y-2">
              <div className="h-2 w-full rounded skeleton-shimmer" />
              <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            </div>
          ) : (
            <div className="space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-3 w-3" /> {insights.tier}
                </span>
                <span className="font-mono text-[10px] font-bold tabular-nums text-slate-700 dark:text-slate-200">
                  {insights.score}% intent
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${scoreColor}`}
                  style={{ width: `${insights.score}%` }}
                />
              </div>

              <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                {insights.summary}
              </p>

              {insights.factors?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {insights.factors.map((f, i) => (
                    <span
                      key={i}
                      className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-600 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}

              {insights.nextBestAction && (
                <button
                  type="button"
                  onClick={() => onNextBestAction?.(insights.nextBestAction)}
                  disabled={insights.nextBestAction.actionType === 'consent_hold'}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2 text-left text-indigo-800 hover:bg-indigo-100/80 disabled:opacity-50 disabled:cursor-not-allowed dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25 transition"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                      Next Best Action
                    </div>
                    <div className="truncate font-semibold">{insights.nextBestAction.label}</div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              )}
              <div className="text-[9.5px] text-slate-400">
                Computed strictly on masked tokens • Zero raw PII in AI prompt
              </div>
            </div>
          )}
        </AccordionSection>

        <AccordionSection
          title="Identity & Masking"
          meta={student.language}
          open={sections.identity}
          onToggle={() => toggleSection('identity')}
        >
          <div
            className="pii-protected space-y-2.5 text-xs"
            onCopy={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Location</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium">
                {student.city}, {student.state}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Age</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium tabular-nums">
                {student.age} yrs
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Token</span>
              <span className="font-mono text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                {student.contact_token}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Phone</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                <Lock className="h-2.5 w-2.5 text-emerald-500" />
                {student.phone_masked}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Email</span>
              <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate max-w-[165px]">
                {student.email_masked}
              </span>
            </div>
            <p className="pt-1 text-[10px] text-slate-400">
              Copy & print blocked under DPDP policy.
            </p>
          </div>
        </AccordionSection>

        <AccordionSection
          title="DPDP Consent"
          meta={consentWithdrawn ? 'Withdrawn' : isMinorPending ? 'Action Req.' : 'Active'}
          open={sections.dpdp}
          onToggle={() => toggleSection('dpdp')}
        >
          <div className="space-y-3 text-xs">
            {consentWithdrawn ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-2 dark:border-red-900/60 dark:bg-red-950/40">
                <div className="flex items-center gap-1.5 font-semibold text-red-800 dark:text-red-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  Consent Withdrawn (Sec. 6(4))
                </div>
                <p className="text-[11px] text-red-700 dark:text-red-300/90 leading-snug">
                  Reason: <strong>{student.consent_withdrawn_reason || 'Student Request'}</strong>
                  {student.erasure_requested && ' • Flagged for Right to Erasure review.'}
                </p>
                <button
                  type="button"
                  onClick={handleRestoreConsent}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                >
                  <RotateCcw className="h-3 w-3" /> Record Fresh Opt-In
                </button>
              </div>
            ) : isMinorPending ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2.5 dark:border-amber-900/60 dark:bg-amber-950/40">
                <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Minor — Rule 10 consent required
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-300/90 leading-snug">
                  Under age 18. Outreach and portal applications are locked until guardian verification.
                </p>
                <button
                  onClick={onOpenConsentModal}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700"
                >
                  <UserCheck className="h-3.5 w-3.5" /> Verify parental consent
                </button>
              </div>
            ) : student.is_minor ? (
              <div className="space-y-1 pii-protected">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Parental consent verified (Rule 10)
                </div>
                <div className="text-slate-700 dark:text-slate-300">
                  {student.guardian_name} ({student.guardian_relation})
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  {student.guardian_phone_masked}
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Notice accepted (DPDP Sec. 5)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Source: {student.dpdp_consent_source || 'Enquiry Form'}
                </p>
              </div>
            )}

            {/* Unbundled Purpose-Specific Consent Toggles */}
            {!consentWithdrawn && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Unbundled Purposes
                </div>
                {CONSENT_PURPOSES.map((p) => {
                  const enabled = Boolean(consentPrefs[p.key]);
                  return (
                    <div
                      key={p.key}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="text-slate-600 dark:text-slate-300">{p.label}</span>
                      <button
                        type="button"
                        onClick={() => toggleConsentPref(p.key)}
                        aria-label={`Toggle ${p.label}`}
                        className={`relative h-4 w-7 shrink-0 rounded-full transition ${
                          enabled ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition ${
                            enabled ? 'left-[14px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Scheduled-Language Notice Preview (EN / HI) */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowNotice((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Globe className="h-3 w-3" />
                  {showNotice ? 'Hide Sec. 5 Notice' : 'Preview EN/HI Notice'}
                </button>
                {showNotice && (
                  <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 overflow-hidden text-[9px] font-bold">
                    {['EN', 'HI'].map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setNoticeLang(l)}
                        className={`px-1.5 py-0.5 ${
                          noticeLang === l
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-500 dark:bg-[#182132] dark:text-slate-400'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {showNotice && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[10px] leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300">
                  {noticeLang === 'HI'
                    ? 'आपकी व्यक्तिगत जानकारी (मोबाइल/ईमेल) AES-256-GCM द्वारा एन्क्रिप्टेड रखी जाती है और केवल प्रवेश परामर्श हेतु उपयोग की जाती है। आप किसी भी समय सहमति वापस ले सकते हैं।'
                    : 'Your personal data (mobile/email) is encrypted with AES-256-GCM and processed solely for chosen admission counselling purposes. You may withdraw consent or request erasure anytime.'}
                </div>
              )}
            </div>

            {!consentWithdrawn && (
              <button
                type="button"
                onClick={onOpenWithdrawModal}
                className="w-full rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-[10px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60 transition"
              >
                Withdraw Consent / Erasure Request
              </button>
            )}
          </div>
        </AccordionSection>

        <AccordionSection
          title="Pipeline Progress"
          meta={`${STAGES.findIndex((s) => s.id === student.stage) + 1}/${STAGES.length}`}
          open={sections.pipeline}
          onToggle={() => toggleSection('pipeline')}
        >
          <div className="space-y-0.5">
            {STAGES.map((st, idx) => {
              const currentIdx = STAGES.findIndex((s) => s.id === student.stage);
              const active = student.stage === st.id;
              const passed = idx < currentIdx;
              return (
                <button
                  key={st.id}
                  disabled={saving}
                  onClick={() => handleStageChange(st.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                    active
                      ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      active
                        ? 'bg-indigo-600 ring-4 ring-indigo-100 dark:bg-indigo-400 dark:ring-indigo-500/20'
                        : passed
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                  <span className="truncate">{st.label}</span>
                </button>
              );
            })}
          </div>
        </AccordionSection>

        <AccordionSection
          title="UGC-DEB & DEB-ID"
          meta={`${completedCount}/${CHECKLIST_ITEMS.length}`}
          open={sections.checklist}
          onToggle={() => toggleSection('checklist')}
        >
          <div className="space-y-3">
            <button
              onClick={toggleUgcVerified}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                student.ugc_deb_verified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5" />
                UGC-DEB Entitled
              </span>
              <span className="text-[10px] font-semibold">
                {student.ugc_deb_verified ? 'Verified' : 'Mark'}
              </span>
            </button>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={debIdInput}
                onChange={(e) => setDebIdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    saveDebId();
                  }
                }}
                placeholder="DEB-2026-XXXXX"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={saveDebId}
                disabled={savingDeb}
                className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-700"
              >
                {savingDeb ? 'Saving' : 'Save'}
              </button>
            </div>

            <div className="space-y-1">
              {CHECKLIST_ITEMS.map((item) => {
                const done = Boolean(checklist[item.key]);
                return (
                  <button
                    key={item.key}
                    onClick={() => toggleCheckItem(item.key)}
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                  >
                    {done ? (
                      <CheckSquare
                        className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                        strokeWidth={2}
                      />
                    ) : (
                      <Square
                        className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600"
                        strokeWidth={1.75}
                      />
                    )}
                    <span
                      className={
                        done
                          ? 'font-medium text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </AccordionSection>
      </aside>
    </>
  );
}
