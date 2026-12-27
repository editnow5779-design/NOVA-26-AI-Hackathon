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
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, color: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'call', label: 'Call', icon: Phone, color: 'text-violet-600 dark:text-violet-400' },
  { id: 'sms', label: 'SMS', icon: MessageSquare, color: 'text-sky-600 dark:text-sky-400' },
  { id: 'email', label: 'Email', icon: Mail, color: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'web_chat', label: 'Chat', icon: Globe, color: 'text-cyan-600 dark:text-cyan-400' },
  { id: 'video', label: 'Video', icon: Video, color: 'text-fuchsia-600 dark:text-fuchsia-400' },
  { id: 'walk_in', label: 'Walk-in', icon: Building2, color: 'text-amber-600 dark:text-amber-400' },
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
        body: { student_id: student.id, contact_token: student.contact_token, ...payload },
      });
      onEventCreated(res.event);
      setBody('');
      setSubject('');
      setTemplateCode(null);
      setDltTemplateId(null);
      pushToast({
        type: 'success',
        title: `${payload.channel.toUpperCase()} sent via gateway`,
        message: 'Contact decrypted in RAM and wiped.',
        duration: 2600,
      });
      triggerRefresh();
    } catch (err) {
      pushToast({
        type: err.code === 'MINOR_CONSENT_REQUIRED' ? 'warning' : 'danger',
        title: err.code === 'MINOR_CONSENT_REQUIRED' ? 'DPDP Minor Guard blocked outreach' : 'Dispatch failed',
        message: err.message,
      });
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
        title: `Co-Pilot draft (${res.tone})`,
        message: res.minorBlocked ? 'Verify parental consent first.' : 'Review and click Send.',
        duration: 3200,
      });
    } catch (err) {
      pushToast({ type: 'danger', title: 'Co-Pilot unavailable', message: err.message });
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
        subject: subject || `1:1 ${student.course_interest} Video Counselling`,
        body: body.trim() || `Secure Jitsi room created for ${student.course_interest}${inviteParent ? ' (parent invited)' : ''}.`,
        metadata: { inviteParent, scheduledFor: 'Open Room' },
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
    <div className="bg-[#F1F5F9] px-2.5 sm:px-5 pb-3 sm:pb-4 pt-1.5 sm:pt-2 dark:bg-[#0B0F19]">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-card overflow-hidden dark:border-slate-800 dark:bg-[#182132]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-2.5 sm:px-3 dark:border-slate-800">
          <div className="flex items-center gap-0.5 overflow-x-auto whitespace-nowrap no-scrollbar min-w-0 flex-1">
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
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2.5 text-[11px] font-medium transition whitespace-nowrap ${
                    active
                      ? 'text-slate-950 font-semibold dark:text-white'
                      : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? t.color : ''}`} strokeWidth={1.75} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {channel !== 'call' && channel !== 'walk_in' && (
            <button
              type="button"
              onClick={handleCopilot}
              disabled={copilotLoading || isOutboundLocked}
              title="AI Co-Pilot: Suggest Follow-up"
              className="shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15 transition disabled:text-slate-300 dark:disabled:text-slate-600 disabled:hover:bg-transparent disabled:cursor-not-allowed whitespace-nowrap"
            >
              {copilotLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              <span className="hidden sm:inline">Suggest Follow-up</span>
              <span className="sm:hidden">AI Draft</span>
            </button>
          )}
        </div>

        {isMinorPending && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-1.5 font-medium">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Outbound communication locked under DPDP Sec. 9 until parental consent is verified</span>
            </div>
            {onOpenConsentModal && (
              <button
                type="button"
                onClick={onOpenConsentModal}
                className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-amber-700"
              >
                <UserCheck className="h-3 w-3" /> Verify
              </button>
            )}
          </div>
        )}

        <div className="p-3.5">
          {channel === 'call' ? (
            <CallBridgeWidget
              student={student}
              sending={sending}
              disabled={isOutboundLocked}
              onCompleteCall={({ durationSec, outcome, transcript }) =>
                dispatch({ channel: 'call', subject: `SIP Call — ${outcome}`, body: transcript, metadata: { durationSec, outcome, transcript } })
              }
            />
          ) : channel === 'walk_in' ? (
            <div className="flex items-center justify-between gap-3 px-1 py-1">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Log an in-person front-desk visit into {student.full_name}&apos;s timeline.
              </span>
              <button onClick={() => setWalkInOpen(true)} className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                Open check-in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-2">
              {channel === 'whatsapp' && (
                <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1.5 pb-0.5">
                  {WA_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.code}
                      type="button"
                      disabled={isOutboundLocked}
                      onClick={() => { setBody(tpl.build(student)); setTemplateCode(tpl.code); }}
                      className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-1 sm:py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              )}

              {channel === 'sms' && (
                <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1.5 pb-0.5">
                  {SMS_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.code}
                      type="button"
                      disabled={isOutboundLocked}
                      onClick={() => { setBody(tpl.build(student)); setTemplateCode(tpl.code); setDltTemplateId(tpl.dltTemplateId); }}
                      className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-1 sm:py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              )}

              {channel === 'email' && (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    disabled={isOutboundLocked}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject line..."
                    className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 focus:outline-none disabled:opacity-50"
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
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium disabled:opacity-40 ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                              : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-400'
                          }`}
                        >
                          {att}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {channel === 'video' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 pb-0.5">
                  <span>Creates an encrypted self-hosted Jitsi counselling room.</span>
                  <label className={`inline-flex items-center gap-1.5 font-medium ${isOutboundLocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input type="checkbox" disabled={isOutboundLocked} checked={inviteParent} onChange={(e) => setInviteParent(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                    <Users className="h-3 w-3 text-slate-400" /> Invite parent
                  </label>
                </div>
              )}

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
                      ? 'Optional session agenda...'
                      : `Message via ${channel.replace('_', ' ')} (${student.language})...`
                  }
                  className="flex-1 resize-none bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed py-1 px-0.5"
                />
                <button
                  type="submit"
                  disabled={isOutboundLocked || sending || (channel !== 'video' && !body.trim())}
                  className="inline-flex min-h-[44px] sm:min-h-[36px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition"
                >
                  {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isOutboundLocked ? <Lock className="h-3 w-3" /> : <Send className="h-3 w-3" />}
                  <span>{isOutboundLocked ? 'Locked' : channel === 'video' ? 'Create' : 'Send'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <WalkInModal
        student={student}
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        sending={sending}
        onSubmit={({ branch, visitorBadgeId, parentAccompanying, notes }) =>
          dispatch({ channel: 'walk_in', subject: `Walk-in Check-in (${branch})`, body: notes, metadata: { branch, visitorBadgeId, parentAccompanying } })
        }
      />
    </div>
  );
}
