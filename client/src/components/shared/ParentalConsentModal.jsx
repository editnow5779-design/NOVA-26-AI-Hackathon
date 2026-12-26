import React, { useState } from 'react';
import { X, ShieldCheck, UserCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ParentalConsentModal({ student, onClose, onVerified }) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [consentMethod, setConsentMethod] = useState('OTP + DigiLocker Mock');
  const [submitting, setSubmitting] = useState(false);

  if (!student) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest(`/api/students/${student.id}/parental-consent`, {
        method: 'POST',
        body: {
          guardian_name: guardianName,
          guardian_relation: guardianRelation,
          guardian_phone: guardianPhone,
          consent_method: consentMethod,
        },
      });
      pushToast({
        type: 'success',
        title: 'Parental Consent Verified',
        message: `Guardian phone encrypted & masked. Outreach unlocked for ${student.full_name}.`,
      });
      onVerified(data.student);
      triggerRefresh();
      onClose();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Verification Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-elevated border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between bg-amber-50 border-b border-amber-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-amber-700" />
            <h3 className="text-sm font-bold text-amber-950">Verifiable Parental Consent (DPDP Sec 9)</h3>
          </div>
          <button onClick={onClose} className="rounded p-1 text-amber-800 hover:bg-amber-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            Applicant: <strong className="text-slate-900">{student.full_name}</strong> (Age {student.age},{' '}
            {student.course_interest}). Guardian phone will be encrypted with <strong>AES-256-GCM</strong> and
            never exposed raw.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Full Name</label>
            <input
              type="text"
              required
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="e.g., Suresh Sengupta"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
              <select
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              >
                <option>Father</option>
                <option>Mother</option>
                <option>Legal Guardian</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verification Method</label>
              <select
                value={consentMethod}
                onChange={(e) => setConsentMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              >
                <option>OTP + DigiLocker Mock</option>
                <option>Signed Consent PDF</option>
                <option>Video KYC Call</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Guardian Mobile (+91)</label>
            <input
              type="tel"
              required
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="9830100112"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {submitting ? 'Encrypting & Verifying...' : 'Verify & Unlock Outreach'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
