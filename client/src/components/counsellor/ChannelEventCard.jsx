import React, { useState } from 'react';
import {
  Phone,
  MessageCircle,
  MessageSquare,
  Mail,
  Globe,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Building2,
  CheckCheck,
  Paperclip,
  Users,
  ExternalLink,
  ShieldCheck,
  Lock,
  X,
  PhoneOff,
} from 'lucide-react';
import { formatClockTime, formatDuration } from '../../lib/formatters.js';

const CHANNEL_STYLE = {
  whatsapp: {
    icon: MessageCircle,
    label: 'WhatsApp',
    stripe: 'border-l-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  call: {
    icon: Phone,
    label: 'Call',
    stripe: 'border-l-violet-500',
    pill: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  },
  sms: {
    icon: MessageSquare,
    label: 'SMS',
    stripe: 'border-l-sky-500',
    pill: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  email: {
    icon: Mail,
    label: 'Email',
    stripe: 'border-l-indigo-500',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
  web_chat: {
    icon: Globe,
    label: 'Web Chat',
    stripe: 'border-l-cyan-500',
    pill: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
  },
  video: {
    icon: Video,
    label: 'Video',
    stripe: 'border-l-fuchsia-500',
    pill: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30',
  },
  walk_in: {
    icon: Building2,
    label: 'Walk-in',
    stripe: 'border-l-amber-500',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
};

export function ChannelEventCard({ event, student }) {
  const [videoOpen, setVideoOpen] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const st = CHANNEL_STYLE[event.channel] || CHANNEL_STYLE.whatsapp;
  const Icon = st.icon;
  const isInbound = event.direction === 'inbound';
  const isWalkIn = event.channel === 'walk_in';
  const meta = event.metadata || {};

  return (
    <div className={`flex ${isInbound ? 'justify-start' : isWalkIn ? 'justify-center' : 'justify-end'}`}>
      <div
        className={`w-full ${isWalkIn ? 'max-w-lg' : 'max-w-[92%] sm:max-w-[78%]'} rounded-xl border border-l-[3px] px-3 sm:px-4 py-2.5 sm:py-3 shadow-hairline transition ${st.stripe} ${
          isInbound
            ? 'bg-white border-slate-200/90 dark:bg-[#182132] dark:border-slate-700/80'
            : isWalkIn
            ? 'bg-amber-50/40 border-slate-200/90 dark:bg-[#182132] dark:border-slate-700/80'
            : 'bg-indigo-50/35 border-slate-200/90 dark:bg-[#151F33] dark:border-slate-700/90'
        }`}
      >
        {/* Scannable Header Row */}
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.pill}`}>
              <Icon className="h-2.5 w-2.5" strokeWidth={2} />
              {st.label}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {isInbound ? 'Student • Inbound' : isWalkIn ? 'Front Desk' : `${event.actor_name || 'Counsellor'} • Outbound`}
            </span>
            {event.template_code && (
              <span className="hidden sm:inline font-mono text-[9px] text-slate-500 border border-slate-200 bg-white/80 rounded px-1.5 py-px dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                {event.template_code}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-[10px] text-slate-400 tabular-nums shrink-0">
            <span>{formatClockTime(event.created_at)}</span>
            {!isInbound && (event.channel === 'whatsapp' || event.channel === 'web_chat') && (
              <CheckCheck
                className={`h-3.5 w-3.5 ${event.status === 'read' ? 'text-sky-500' : 'text-slate-300 dark:text-slate-600'}`}
                title={`Status: ${event.status}`}
              />
            )}
          </div>
        </div>

        {event.subject && (
          <div className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {event.subject}
          </div>
        )}

        <p className="text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
          {event.body}
        </p>

        {event.channel === 'call' && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px] space-y-1 text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
                Duration {formatDuration(meta.duration_sec || 0)}
              </span>
              {meta.outcome && <span>• {meta.outcome}</span>}
              {meta.call_sid && <span className="ml-auto font-mono text-[9px] text-slate-400">{meta.call_sid}</span>}
            </div>
            {meta.transcript_summary && (
              <p className="text-[11px] leading-snug">{meta.transcript_summary}</p>
            )}
          </div>
        )}

        {event.channel === 'email' && Array.isArray(meta.attachments) && meta.attachments.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {meta.attachments.map((att) => (
              <span
                key={att}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Paperclip className="h-2.5 w-2.5 text-slate-400" />
                {att}
              </span>
            ))}
          </div>
        )}

        {event.channel === 'video' && meta.room_url && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#111827]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                <Video className="h-3.5 w-3.5 text-fuchsia-500" />
                <span>{meta.room_name || 'Jitsi Room'}</span>
                {meta.invite_parent && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Parent invited
                  </span>
                )}
              </div>
              <div className="truncate font-mono text-[10px] text-slate-400">{meta.room_url}</div>
            </div>
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              className="inline-flex items-center gap-1 rounded-md bg-fuchsia-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-fuchsia-700 transition"
            >
              <ExternalLink className="h-3 w-3" /> {meta.scheduled_for || 'Open Room'}
            </button>
          </div>
        )}

        {videoOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0F172A] text-white shadow-elevated">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-fuchsia-400" />
                  <h4 className="text-sm font-semibold">{meta.room_name || 'Jitsi Counselling Room'}</h4>
                  {meta.invite_parent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      <Users className="h-2.5 w-2.5" /> Parent Invited
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setVideoOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="relative flex h-52 flex-col items-center justify-center rounded-xl bg-slate-950 border border-slate-800 text-center p-4">
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    <Lock className="h-2.5 w-2.5" /> E2EE WebRTC Preview
                  </span>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-fuchsia-600/25 text-fuchsia-300 ring-1 ring-fuchsia-500/40 mb-3">
                    {camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5 text-slate-500" />}
                  </div>
                  <div className="text-sm font-semibold">{student?.full_name || 'Student Participant'}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{student?.course_interest} Counselling</div>
                  <div className="mt-2 font-mono text-[10px] text-slate-500 break-all">{meta.room_url}</div>
                </div>
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMicOn((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                      micOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-600 text-white'
                    }`}
                  >
                    {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    {micOn ? 'Mic On' : 'Muted'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamOn((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                      camOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-600 text-white'
                    }`}
                  >
                    {camOn ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
                    {camOn ? 'Video On' : 'Camera Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
                  >
                    <PhoneOff className="h-3.5 w-3.5" /> Leave
                  </button>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Zero Personal Phone Numbers Shared • Self-Hosted Jitsi (India Relay)
                </div>
              </div>
            </div>
          </div>
        )}

        {event.channel === 'walk_in' && (
          <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
            {meta.branch && <span>{meta.branch}</span>}
            {meta.visitor_badge_id && <span className="font-mono">Badge {meta.visitor_badge_id}</span>}
            {meta.parent_accompanying && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Parent accompanying
              </span>
            )}
          </div>
        )}

        {event.channel === 'sms' && meta.dlt_template_id && (
          <div className="mt-2 flex items-center gap-1 text-[9px] font-mono text-slate-400">
            <ShieldCheck className="h-2.5 w-2.5 text-emerald-500" />
            DLT {meta.sender_id || 'EDUCRM'} • {meta.dlt_template_id}
          </div>
        )}
      </div>
    </div>
  );
}
