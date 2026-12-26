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
  call: { icon: Phone, label: 'Call', bg: 'bg-violet-50', ring: 'border-violet-200', badge: 'bg-violet-100 text-violet-800' },
  whatsapp: { icon: MessageCircle, label: 'WhatsApp', bg: 'bg-emerald-50', ring: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-800' },
  sms: { icon: MessageSquare, label: 'SMS (DLT)', bg: 'bg-sky-50', ring: 'border-sky-200', badge: 'bg-sky-100 text-sky-800' },
  email: { icon: Mail, label: 'Email', bg: 'bg-indigo-50', ring: 'border-indigo-200', badge: 'bg-indigo-100 text-indigo-800' },
  web_chat: { icon: Globe, label: 'Web Chat', bg: 'bg-cyan-50', ring: 'border-cyan-200', badge: 'bg-cyan-100 text-cyan-800' },
  video: { icon: Video, label: 'Video (Jitsi)', bg: 'bg-fuchsia-50', ring: 'border-fuchsia-200', badge: 'bg-fuchsia-100 text-fuchsia-800' },
  walk_in: { icon: Building2, label: 'Walk-in', bg: 'bg-amber-50', ring: 'border-amber-200', badge: 'bg-amber-100 text-amber-800' },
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
        className={`w-full ${isWalkIn ? 'max-w-xl' : 'max-w-[85%]'} rounded-2xl border p-3.5 shadow-card ${
          isInbound
            ? 'bg-white border-slate-200 rounded-tl-sm'
            : `${st.bg} ${st.ring} rounded-tr-sm`
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
              <Icon className="h-3 w-3" />
              {st.label}
            </span>
            <span className="text-[10px] font-medium text-slate-500">
              {isInbound ? 'Student • Inbound' : isWalkIn ? 'Front-Desk • In-Person' : `${event.actor_name || 'Counsellor'} • Outbound`}
            </span>
            {event.template_code && (
              <span className="rounded bg-white/80 border border-slate-200 px-1.5 py-px font-mono text-[9px] text-slate-600">
                {event.template_code}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 tabular-nums">
            <span>{formatClockTime(event.created_at)}</span>
            {!isInbound && (event.channel === 'whatsapp' || event.channel === 'web_chat') && (
              <CheckCheck
                className={`h-3.5 w-3.5 ${event.status === 'read' ? 'text-sky-500' : 'text-slate-400'}`}
                title={`Status: ${event.status}`}
              />
            )}
          </div>
        </div>

        {/* Optional Subject */}
        {event.subject && (
          <div className="text-xs font-bold text-slate-900 mb-1">{event.subject}</div>
        )}

        {/* Body */}
        <p className="text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">{event.body}</p>

        {/* Channel-Specific Rich Metadata */}
        {event.channel === 'call' && (
          <div className="mt-2.5 rounded-xl bg-white/90 border border-violet-200/80 p-2.5 text-[11px] space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-violet-100 px-1.5 py-0.5 font-semibold text-violet-800 tabular-nums">
                Duration: {formatDuration(meta.duration_sec || 0)}
              </span>
              {meta.outcome && (
                <span className="font-semibold text-slate-700">{meta.outcome}</span>
              )}
              {meta.call_sid && (
                <span className="ml-auto font-mono text-[9px] text-slate-400">{meta.call_sid}</span>
              )}
            </div>
            {meta.transcript_summary && (
              <p className="text-[11px] text-slate-600">
                <strong className="text-slate-700">Transcript Summary:</strong> {meta.transcript_summary}
              </p>
            )}
          </div>
        )}

        {event.channel === 'email' && Array.isArray(meta.attachments) && meta.attachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {meta.attachments.map((att) => (
              <span
                key={att}
                className="inline-flex items-center gap-1 rounded-md bg-white/90 border border-indigo-200 px-2 py-0.5 text-[10px] font-medium text-indigo-800"
              >
                <Paperclip className="h-3 w-3" />
                {att}
              </span>
            ))}
          </div>
        )}

        {event.channel === 'video' && meta.room_url && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 border border-fuchsia-200 px-3 py-2 text-[11px]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-fuchsia-900">
                <Video className="h-3.5 w-3.5" />
                {meta.room_name || 'Jitsi Counselling Room'}
                {meta.invite_parent && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                    <Users className="h-2.5 w-2.5" /> Parent Invited
                  </span>
                )}
              </div>
              <div className="truncate font-mono text-[10px] text-slate-500">{meta.room_url}</div>
            </div>
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-fuchsia-700 transition shadow-sm"
            >
              <ExternalLink className="h-3 w-3" /> {meta.scheduled_for || 'Open Room'}
            </button>
          </div>
        )}

        {videoOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl border border-fuchsia-500/40 bg-slate-900 text-white shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-fuchsia-400" />
                  <h4 className="text-sm font-bold">{meta.room_name || 'Jitsi Counselling Room'}</h4>
                  {meta.invite_parent && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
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
                {/* Simulated Video Stage */}
                <div className="relative flex h-52 flex-col items-center justify-center rounded-xl bg-slate-950 border border-slate-800 text-center p-4">
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    <Lock className="h-2.5 w-2.5" /> E2EE WebRTC Preview
                  </span>
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-fuchsia-600/30 text-fuchsia-300 ring-2 ring-fuchsia-500/40 mb-2">
                    {camOn ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6 text-slate-400" />}
                  </div>
                  <div className="text-sm font-bold">{student?.full_name || 'Student Participant'}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {student?.course_interest || 'Online Higher Education'} Counselling Session
                  </div>
                  <div className="mt-2 font-mono text-[10px] text-fuchsia-300 break-all">
                    {meta.room_url}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMicOn((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      micOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-600 text-white hover:bg-red-500'
                    }`}
                  >
                    {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    {micOn ? 'Mic On' : 'Muted'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamOn((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      camOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-600 text-white hover:bg-red-500'
                    }`}
                  >
                    {camOn ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
                    {camOn ? 'Video On' : 'Camera Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    <PhoneOff className="h-3.5 w-3.5" /> Close Room
                  </button>
                </div>

                <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 px-3 py-2 text-[11px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Zero Personal Phone Numbers Shared • Self-Hosted Jitsi (India Relay)
                </div>
              </div>
            </div>
          </div>
        )}

        {event.channel === 'walk_in' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-amber-900">
            {meta.branch && (
              <span className="rounded bg-white/90 border border-amber-200 px-2 py-0.5 font-medium">
                {meta.branch}
              </span>
            )}
            {meta.visitor_badge_id && (
              <span className="rounded bg-white/90 border border-amber-200 px-2 py-0.5 font-mono font-semibold">
                Badge: {meta.visitor_badge_id}
              </span>
            )}
            {meta.parent_accompanying && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                <Users className="h-3 w-3" /> Parent Accompanying
              </span>
            )}
          </div>
        )}

        {event.channel === 'sms' && meta.dlt_template_id && (
          <div className="mt-1.5 flex items-center gap-1 text-[9px] font-mono text-sky-700">
            <ShieldCheck className="h-3 w-3" />
            DLT Verified • Header: {meta.sender_id || 'EDUCRM'} • ID: {meta.dlt_template_id}
          </div>
        )}
      </div>
    </div>
  );
}
