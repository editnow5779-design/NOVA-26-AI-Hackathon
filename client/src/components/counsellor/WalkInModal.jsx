import React, { useState, useEffect } from 'react';
import { X, Building2, CheckCircle2 } from 'lucide-react';

export function WalkInModal({ student, open, onClose, onSubmit, sending }) {
  const [branch, setBranch] = useState('Gurgaon HQ — Cyber Hub');
  const [visitorBadgeId, setVisitorBadgeId] = useState(`VIS-${Math.floor(4300 + Math.random() * 500)}`);
  const [parentAccompanying, setParentAccompanying] = useState(Boolean(student?.is_minor));
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open && student?.id) {
      setVisitorBadgeId(`VIS-${Math.floor(4300 + Math.random() * 500)}`);
      setParentAccompanying(Boolean(student.is_minor));
      setNotes('');
    }
  }, [open, student?.id, student?.is_minor]);

  if (!open || !student) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({ branch, visitorBadgeId, parentAccompanying, notes: notes.trim() || `Walk-in counselling visit at ${branch} for ${student.course_interest}.` });
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-[#1E293B]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold text-[13px]">
            <Building2 className="h-4 w-4 text-amber-500" />
            Front-Desk Walk-in Check-in
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300">
            Visitor: <strong className="text-slate-900 dark:text-white">{student.full_name}</strong> ({student.course_interest})
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Branch Location</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100">
              <option>Gurgaon HQ — Cyber Hub</option>
              <option>Noida Sector 62 — Admission Center</option>
              <option>Bengaluru — Koramangala Hub</option>
              <option>Pune — Hinjewadi Desk</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Visitor Badge ID</label>
            <input type="text" required value={visitorBadgeId} onChange={(e) => setVisitorBadgeId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100" />
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer dark:border-slate-700 dark:bg-[#111827]">
            <input type="checkbox" checked={parentAccompanying} onChange={(e) => setParentAccompanying(e.target.checked)} className="h-3.5 w-3.5 rounded text-indigo-600" />
            <span className="text-xs text-slate-700 dark:text-slate-300">Parent / guardian accompanying visitor</span>
          </label>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Documents shown, preferences..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
            <button type="submit" disabled={sending} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
              <CheckCircle2 className="h-3.5 w-3.5" /> {sending ? 'Logging...' : 'Log check-in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
