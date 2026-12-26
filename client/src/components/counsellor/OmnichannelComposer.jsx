import React, { useState } from 'react';
import {
  Phone,
  MessageCircle,
  MessageSquare,
  Mail,
  Globe,
  Video,
  Building2,
  Send,
  Sparkles,
  Users,
  Paperclip,
  Loader2,
  Lock,
  UserCheck,
} from 'lucide-react';
import { WA_TEMPLATES, SMS_TEMPLATES, EMAIL_ATTACHMENTS } from '../../lib/constants.js';
import { apiRequest } from '../../lib/api.js';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { CallBridgeWidget } from './CallBridgeWidget.jsx';
import { WalkInModal } from './WalkInModal.jsx';

const TABS = [
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, activeCls: 'text-emerald-700 border-emerald-600 bg-emerald-50/70' },
  { id: 'call', label: 'Call', icon: Phone, activeCls: 'text-violet-700 border-violet-600 bg-violet-50/70' },
  { id: 'sms', label: 'SMS', icon: MessageSquare, activeCls: 'text-sky-700 border-sky-600 bg-sky-50/70' },
  { id: 'email', label: 'Email', icon: Mail, activeCls: 'text-indigo-700 border-indigo-600 bg-indigo-50/70' },
  { id: 'web_chat', label: 'Web Chat', icon: Globe, activeCls: 'text-cyan-700 border-cyan-600 bg-cyan-50/70' },
  { id: 'video', label: 'Video', icon: Video, activeCls: 'text-fuchsia-700 border-fuchsia-600 bg-fuchsia-50/70' },
  { id: 'walk_in', label: 'Walk-in', icon: Building2, activeCls: 'text-amber-700 border-amber-600 bg-amber-50/70' },
];

export function OmnichannelComposer({ student, onEventCreated, onOpenConsentModal }) {
  const { pushToast, triggerRefresh } = useSecurity();
  const [channel, setChannel] = useState('whatsapp');
  const [body, setBody] = useState('');
  const [subject, setSubject] = useState('');
  const [templateCode, setTemplateCode] = useState(null);
  const [dltTemplateId, setDltTemplateId] = useState(null);
  const [selectedAttachments, setSelectedAttachments] = useState([EMAIL_ATTACHMENTS[0]]);
  const [inviteParent, setInviteParent] = useState(false);
  const [sending, setSending] = useState(false);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);

  if (!student) return null;

  const isMinorPending = Boolean(student.is_minor && student.parental_consent_status !== 'verified');
  const isOutboundLocked = isMinorPending && channel !== 'walk_in';

  const dispatch = async (payload) => {
    setSending(true);
    try {
      const res = await apiRequest('/api/gateway/outbound', {
        method: 'POST',
        body: {
          student_id: student.id,
          contact_token: student.contact_token,
          ...payload,
        },
      });
      onEventCreated(res.event);
      setBody('');
      setSubject('');
      setTemplateCode(null);
      setDltTemplateId(null);
      pushToast({
        type: 'success',
        title: `${payload.channel.toUpperCase()} Dispatched via Gateway`,
        message: 'Contact decrypted strictly in RAM & wiped after execution.',
        duration: 3000,
      });
      triggerRefresh();
    } catch (err) {
      if (err.code === 'MINOR_CONSENT_REQUIRED') {
        pushToast({
          type: 'warning',
          title: 'DPDP Minor Guard Blocked Outreach',
          message: err.message,
          duration: 6000,
        });
      } else {
        pushToast({ type: 'danger', title: 'Dispatch Failed', message: err.message });
      }
    } finally {
      setSending(false);
    }
  };

  const handleCopilot = async () => {
    setCopilotLoading(true);
    try {
      const res = await apiRequest('/api/gateway/copilot', {
        method: 'POST',
        body: { student_id: student.id, channel },
      });
      setBody(res.draft || '');
      if (res.subject) setSubject(res.subject);
      pushToast({
        type: res.minorBlocked ? 'warning' : 'info',
        title: `AI Co-Pilot Draft (${res.tone})`,
        message: res.minorBlocked
          ? 'Minor Guard detected — verify parental consent before sending.'
          : 'Review, edit if needed, and click Send (human-in-the-loop).',
        duration: 3800,
      });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Co-Pilot Unavailable', message: err.message });
    } finally {
      setCopilotLoading(false);
    }
  };

  const toggleAttachment = (att) => {
    setSelectedAttachments((prev) =>
      prev.includes(att) ? prev.filter((a) => a !== att) : [...prev, att]
    );
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (isOutboundLocked) return;
    if (channel === 'video') {
      await dispatch({
        channel: 'video',
        subject: subject || `1:1 ${student.course_interest} Video Counselling Room`,
        body: body.trim() || `Created a secure Jitsi counselling session link for ${student.course_interest}${inviteParent ? ' (Parent/Guardian invited)' : ''}.`,
        metadata: { inviteParent, scheduledFor: 'Instant Room' },
      });
      return;
    }
    if (!body.trim()) return;
    await dispatch({
      channel,
      subject: channel === 'email' ? subject || `${student.course_interest} — Counselling Details` : null,
      body: body.trim(),
      template_code: templateCode,
      metadata:
        channel === 'email'
          ? { attachments: selectedAttachments }
          : channel === 'sms' && dltTemplateId
          ? { dltTemplateId }
          : {},
    });
  };

  return (
    <div className="border-t border-slate-200 bg-white">
      {/* 7-Channel Tab Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 px-3 overflow-x-auto scroll-thin">
        <div className="flex">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = channel === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setChannel(t.id);
                  if (t.id === 'walk_in') setWalkInOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-[11px] font-semibold transition whitespace-nowrap ${
                  active ? t.activeCls : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* AI Counsellor Co-Pilot Button */}
        {channel !== 'call' && channel !== 'walk_in' && (
          <button
            type="button"
            onClick={handleCopilot}
            disabled={copilotLoading || isOutboundLocked}
            className="ml-2 shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copilotLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            Suggest Follow-up
          </button>
        )}
      </div>

      {/* DPDP Sec. 9 Minor Lock Banner inside Composer */}
      {isMinorPending && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/95 px-3.5 py-2 text-[11px] text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>
              Outbound communication locked under DPDP Sec. 9 until parental consent is verified
            </span>
          </div>
          {onOpenConsentModal && (
            <button
              type="button"
              onClick={onOpenConsentModal}
              className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-amber-700 transition"
            >
              <UserCheck className="h-3 w-3" />
              Verify Parental Consent
            </button>
          )}
        </div>
      )}

      {/* Channel Body */}
      <div className="p-3">
        {channel === 'call' ? (
          <CallBridgeWidget
            student={student}
            sending={sending}
            disabled={isOutboundLocked}
            onCompleteCall={({ durationSec, outcome, transcript }) =>
              dispatch({
                channel: 'call',
                subject: `SIP Counselling Call — ${outcome}`,
                body: transcript,
                metadata: { durationSec, outcome, transcript },
              })
            }
          />
        ) : channel === 'walk_in' ? (
          <div className="flex items-center justify-between rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5">
            <span className="text-xs font-medium text-amber-900">
              Record an in-person campus/center visit directly into {student.full_name}&apos;s unified timeline.
            </span>
            <button
              onClick={() => setWalkInOpen(true)}
              className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Open Check-in Modal
            </button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-2">
            {/* Quick WhatsApp Templates */}
            {channel === 'whatsapp' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-400">Quick Templates:</span>
                {WA_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.code}
                    type="button"
                    disabled={isOutboundLocked}
                    onClick={() => {
                      setBody(tpl.build(student));
                      setTemplateCode(tpl.code);
                    }}
                    className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            )}

            {/* Quick DLT SMS Templates */}
            {channel === 'sms' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-400">DLT Templates:</span>
                {SMS_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.code}
                    type="button"
                    disabled={isOutboundLocked}
                    onClick={() => {
                      setBody(tpl.build(student));
                      setTemplateCode(tpl.code);
                      setDltTemplateId(tpl.dltTemplateId);
                    }}
                    className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-semibold text-sky-800 hover:bg-sky-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            )}

            {/* Email Subject + Attachment Tags */}
            {channel === 'email' && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  disabled={isOutboundLocked}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Email subject (e.g., UGC-DEB Approved Universities & Fee Sheet)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <div className="flex flex-wrap items-center gap-1">
                  <Paperclip className="h-3 w-3 text-slate-400 mr-0.5" />
                  {EMAIL_ATTACHMENTS.map((att) => {
                    const selected = selectedAttachments.includes(att);
                    return (
                      <button
                        key={att}
                        type="button"
                        disabled={isOutboundLocked}
                        onClick={() => toggleAttachment(att)}
                        className={`rounded border px-2 py-0.5 text-[10px] font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {att}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Video Jitsi Toggle */}
            {channel === 'video' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-fuchsia-50 border border-fuchsia-200 px-3 py-2 text-xs">
                <span className="font-medium text-fuchsia-900">
                  Generates a secure self-hosted Jitsi/WebRTC room link & posts to timeline.
                </span>
                <label className={`inline-flex items-center gap-1.5 font-semibold text-fuchsia-800 ${isOutboundLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    disabled={isOutboundLocked}
                    checked={inviteParent}
                    onChange={(e) => setInviteParent(e.target.checked)}
                    className="h-3.5 w-3.5 rounded text-fuchsia-600 disabled:cursor-not-allowed"
                  />
                  <Users className="h-3.5 w-3.5" /> Invite Parent
                </label>
              </div>
            )}

            {/* Composer Input + Send */}
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                disabled={isOutboundLocked}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  isOutboundLocked
                    ? 'Outbound communication locked under DPDP Sec. 9 until parental consent is verified.'
                    : channel === 'video'
                    ? 'Optional agenda note for the Jitsi counselling invite...'
                    : `Write ${channel.replace('_', ' ')} message (${student.language === 'HI' ? 'Hindi/English' : 'English'})...`
                }
                className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={isOutboundLocked || sending || (channel !== 'video' && !body.trim())}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition"
              >
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isOutboundLocked ? <Lock className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                {isOutboundLocked ? 'Locked' : channel === 'video' ? 'Create Room' : 'Send'}
              </button>
            </div>
          </form>
        )}
      </div>

      <WalkInModal
        student={student}
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        sending={sending}
        onSubmit={({ branch, visitorBadgeId, parentAccompanying, notes }) =>
          dispatch({
            channel: 'walk_in',
            subject: `Front-Desk Check-in (${branch})`,
            body: notes,
            metadata: { branch, visitorBadgeId, parentAccompanying },
          })
        }
      />
    </div>
  );
}
