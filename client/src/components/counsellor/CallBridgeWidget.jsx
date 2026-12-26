import React, { useState, useEffect } from 'react';
import { PhoneCall, PhoneOff, ShieldCheck, Loader2 } from 'lucide-react';
import { formatDuration } from '../../lib/formatters.js';

export function CallBridgeWidget({ student, onCompleteCall, disabled, sending }) {
  const [phase, setPhase] = useState('idle'); // idle | connecting | connected | summary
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-50 border border-violet-200 px-3.5 py-2.5">
        <div className="text-xs text-violet-900">
          <div className="font-semibold flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Asterisk SIP Office Bridge (Number Masked in RAM)
          </div>
          <div className="text-[11px] text-violet-700 mt-0.5 pii-protected">
            Destination resolved via <span className="font-mono">{student.contact_token}</span> ({student.phone_masked})
          </div>
        </div>
        <button
          onClick={() => setPhase('connecting')}
          disabled={disabled || sending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 transition"
        >
          <PhoneCall className="h-3.5 w-3.5" />
          Click-to-Call Desk Bridge
        </button>
      </div>
    );
  }

  if (phase === 'connecting') {
    return (
      <div className="flex items-center justify-between rounded-xl bg-slate-900 text-white px-4 py-3">
        <div className="flex items-center gap-2.5 text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
          <div>
            <div className="font-semibold">Connecting via SIP Desk Bridge...</div>
            <div className="text-[11px] text-slate-400 pii-protected">
              Decrypting token strictly inside gateway RAM • {student.phone_masked}
            </div>
          </div>
        </div>
        <button
          onClick={() => setPhase('idle')}
          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-500"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (phase === 'connected') {
    return (
      <div className="flex items-center justify-between rounded-xl bg-emerald-950 text-emerald-50 px-4 py-3 border border-emerald-500/40">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
          <div>
            <div className="text-xs font-bold">Call Connected • {student.full_name}</div>
            <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
              {formatDuration(elapsed)}
            </div>
          </div>
        </div>
        <button
          onClick={() => setPhase('summary')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500"
        >
          <PhoneOff className="h-3.5 w-3.5" />
          End & Log Call
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-violet-950">
        <span>Call Completed • Duration {formatDuration(Math.max(elapsed, 1))}</span>
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value)}
          className="rounded border border-violet-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800"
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
        placeholder="Transcript summary / counsellor notes..."
        className="w-full rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs focus:border-violet-500 focus:outline-none"
      />
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setPhase('idle')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600"
        >
          Discard
        </button>
        <button
          onClick={handleSaveCall}
          disabled={sending}
          className="rounded-lg bg-violet-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
        >
          {sending ? 'Logging...' : 'Save Call Summary to Timeline'}
        </button>
      </div>
    </div>
  );
}
