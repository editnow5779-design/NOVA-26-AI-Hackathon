import React, { useState, useEffect } from 'react';
import { PhoneCall, PhoneOff, Loader2, Lock } from 'lucide-react';
import { formatDuration } from '../../lib/formatters.js';

export function CallBridgeWidget({ student, onCompleteCall, disabled, sending }) {
  const [phase, setPhase] = useState('idle');
  const [elapsed, setElapsed] = useState(0);
  const [outcome, setOutcome] = useState('Qualified — Shortlist Requested');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setPhase('idle');
    setElapsed(0);
    setNotes('');
  }, [student?.id]);

  useEffect(() => {
    if (phase === 'connecting') {
      const t = setTimeout(() => setPhase('connected'), 1400);
      return () => clearTimeout(t);
    }
    if (phase === 'connected') {
      const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [phase]);

  const handleSaveCall = async () => {
    await onCompleteCall({
      durationSec: Math.max(elapsed, 1),
      outcome,
      transcript:
        notes.trim() ||
        `Counsellor discussed ${student.course_interest} eligibility, UGC-DEB recognition, and flexible EMI options. Outcome: ${outcome}.`,
    });
    setPhase('idle');
    setElapsed(0);
    setNotes('');
  };

  if (phase === 'idle') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1">
        <div className="text-xs">
          <div className="font-semibold text-slate-900 dark:text-slate-100">Asterisk SIP Office Bridge</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 pii-protected">
            Masked: <span className="font-mono">{student.phone_masked}</span> (decrypted strictly in RAM)
          </div>
        </div>
        <button
          onClick={() => setPhase('connecting')}
          disabled={disabled || sending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition"
        >
          {disabled ? <Lock className="h-3.5 w-3.5" /> : <PhoneCall className="h-3.5 w-3.5" />}
          {disabled ? 'Locked' : 'Click to Call'}
        </button>
      </div>
    );
  }

  if (phase === 'connecting') {
    return (
      <div className="flex items-center justify-between rounded-lg bg-slate-900 text-white px-4 py-2.5 dark:bg-slate-950">
        <div className="flex items-center gap-2.5 text-xs">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
          <span>Connecting SIP bridge • {student.phone_masked}</span>
        </div>
        <button onClick={() => setPhase('idle')} className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] hover:bg-white/20">
          Cancel
        </button>
      </div>
    );
  }

  if (phase === 'connected') {
    return (
      <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/40">
        <div className="flex items-center gap-3 text-xs font-medium text-slate-900 dark:text-slate-100">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Connected • <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{formatDuration(elapsed)}</span></span>
        </div>
        <button onClick={() => setPhase('summary')} className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700">
          <PhoneOff className="h-3 w-3" /> End call
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
          Duration {formatDuration(Math.max(elapsed, 1))}
        </span>
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value)}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-200"
        >
          <option>Qualified — Shortlist Requested</option>
          <option>Callback Scheduled</option>
          <option>EMI / Fee Details Requested</option>
          <option>Parent Discussion Needed</option>
          <option>No Answer / Voicemail</option>
        </select>
      </div>
      <textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Transcript summary or follow-up notes..."
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 focus:outline-none"
      />
      <div className="flex justify-end gap-2">
        <button onClick={() => setPhase('idle')} className="rounded-md border border-slate-200 px-3 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
          Discard
        </button>
        <button onClick={handleSaveCall} disabled={sending} className="rounded-md bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {sending ? 'Saving...' : 'Log call summary'}
        </button>
      </div>
    </div>
  );
}
