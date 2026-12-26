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
    await onSubmit({
      branch,
      visitorBadgeId,
      parentAccompanying,
      notes: notes.trim() || `Walk-in counselling visit at ${branch} for ${student.course_interest}.`,
    });
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden">
        <div className="flex items-center justify-between bg-amber-50 border-b border-amber-200 px-5 py-3.5">
          <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
            <Building2 className="h-4 w-4 text-amber-600" />
            Front-Desk Walk-in Check-in
          </div>
          <button onClick={onClose} className="rounded p-1 hover:bg-amber-100 text-amber-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            Checking in <strong className="text-slate-900">{student.full_name}</strong> ({student.course_interest})
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Branch Location</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option>Gurgaon HQ — Cyber Hub</option>
              <option>Noida Sector 62 — Admission Center</option>
              <option>Bengaluru — Koramangala Hub</option>
              <option>Pune — Hinjewadi Desk</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Visitor Badge ID</label>
            <input
              type="text"
              required
              value={visitorBadgeId}
              onChange={(e) => setVisitorBadgeId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={parentAccompanying}
              onChange={(e) => setParentAccompanying(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span className="text-xs font-medium text-slate-800">
              Parent / Guardian Accompanying Visitor
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Counsellor Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Documents shown, university preferences, parent questions..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {sending ? 'Checking in...' : 'Log Walk-in to Timeline'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
