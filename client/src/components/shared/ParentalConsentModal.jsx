import React, { useState } from 'react';
import { X, ShieldCheck, UserCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ParentalConsentModal({ student, onClose, onVerified }) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [consentMethod, setConsentMethod] = useState('OTP + DigiLocker Rule 10');
  const [attested, setAttested] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!student) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest(`/api/students/${student.id}/parental-consent`, {
        method: 'POST',
        body: { guardian_name: guardianName, guardian_relation: guardianRelation, guardian_phone: guardianPhone, consent_method: consentMethod },
      });
      pushToast({ type: 'success', title: 'Parental consent verified', message: `Outreach unlocked for ${student.full_name}.` });
      onVerified(data.student);
      triggerRefresh();
      onClose();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Verification failed', message: err.message });
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-[#1E293B]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold text-[13px]">
            <UserCheck className="h-4 w-4 text-amber-500" />
            Verifiable Parental Consent (DPDP Sec. 9)
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            Applicant: <strong>{student.full_name}</strong> (Age {student.age}, {student.course_interest}). Guardian phone encrypted with <strong>AES-256-GCM</strong>.
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Parent / Guardian Name</label>
            <input type="text" required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="e.g., Suresh Sengupta" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Relationship</label>
              <select value={guardianRelation} onChange={(e) => setGuardianRelation(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100">
                <option>Father</option><option>Mother</option><option>Legal Guardian</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Method</label>
              <select value={consentMethod} onChange={(e) => setConsentMethod(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100">
                <option>OTP + DigiLocker Rule 10</option><option>Signed Consent PDF</option><option>Video KYC Call</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Guardian Mobile (+91)</label>
            <input type="tel" required value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="9830100112" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100" />
          </div>
          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 cursor-pointer dark:border-slate-700 dark:bg-[#111827]">
            <input type="checkbox" checked={attested} onChange={(e) => setAttested(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 rounded text-indigo-600" />
            <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              I confirm guardian identity & age attestation verified under <strong>DPDP Rules Rule 10</strong> (zero raw phone stored in browser).
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
            <button type="submit" disabled={submitting || !attested} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              <ShieldCheck className="h-3.5 w-3.5" /> {submitting ? 'Verifying...' : 'Verify & unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
