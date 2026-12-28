import React, { useState } from 'react';
import { X, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ConsentWithdrawalModal({ student, onClose, onUpdated }) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [reason, setReason] = useState('Student Request');
  const [requestErasure, setRequestErasure] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!student) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/students/${student.id}/withdraw-consent`, {
        method: 'POST',
        body: { reason, request_erasure: requestErasure },
      });
      onUpdated(res.student);
      pushToast({
        type: 'warning',
        title: requestErasure ? 'Consent withdrawn & erasure logged' : 'DPDP Consent withdrawn',
        message: `Outbound outreach halted for ${student.full_name}. Recorded in SHA-256 audit chain.`,
        duration: 4500,
      });
      triggerRefresh();
      onClose();
    } catch (err) {
      pushToast({ type: 'danger', title: 'Withdrawal failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-red-200 bg-white shadow-elevated dark:border-red-900/60 dark:bg-[#1E293B]">
        <div className="flex items-center justify-between border-b border-red-200/80 bg-red-50 px-5 py-3.5 dark:border-red-900/60 dark:bg-red-950/40">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-semibold text-[13px]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Withdraw Consent (DPDP Sec. 6(4))
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-red-600/70 hover:bg-red-100 dark:hover:bg-red-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            This immediately locks all outbound calls, WhatsApp, SMS, email, and video outreach for{' '}
            <strong className="text-slate-900 dark:text-white">{student.full_name}</strong> ({student.contact_token}) and logs the withdrawal in the tamper-evident audit chain.
          </p>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Withdrawal Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100"
            >
              <option>Student Request</option>
              <option>Not Interested in Program</option>
              <option>Duplicate Record</option>
              <option>Right to Erasure Request</option>
            </select>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 cursor-pointer dark:border-slate-700 dark:bg-[#111827]">
            <input
              type="checkbox"
              checked={requestErasure}
              onChange={(e) => setRequestErasure(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 rounded text-red-600"
            />
            <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              Also flag for <strong>Right to Erasure</strong> review by Manager / DPO (retains statutory hash-chained audit record only).
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {submitting ? 'Processing...' : 'Confirm Withdrawal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
