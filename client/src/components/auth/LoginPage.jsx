import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Wifi,
  Laptop,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Loader2,
  ChevronDown,
  MessageSquareText,
  Lock,
  BadgeCheck,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { BrandLogo } from '../shared/BrandLogo.jsx';
import { ThemeSwitcher } from '../shared/ThemeSwitcher.jsx';
import { NETWORK_OPTIONS, DEVICE_OPTIONS } from '../../lib/constants.js';

const TEST_ACCOUNTS = [
  {
    role: 'Counsellor / Advisor',
    name: 'Ananya Sharma',
    email: 'ananya@educrm.in',
    password: 'EduCRM@2026',
    access: 'Own assigned leads & 7-channel desk only',
    dot: 'bg-indigo-500',
  },
  {
    role: 'Team Lead',
    name: 'Rohan Malhotra',
    email: 'rohan@educrm.in',
    password: 'EduCRM@2026',
    access: '5-stage Kanban, SLA alerts & auto-allocation rules',
    dot: 'bg-sky-500',
  },
  {
    role: 'Manager / DPO',
    name: 'Meera Iyer',
    email: 'meera@educrm.in',
    password: 'EduCRM@2026',
    access: 'Device registry, audit chain & cost analytics',
    dot: 'bg-emerald-500',
  },
];

export function LoginPage() {
  const { login, simulatedIp, setSimulatedIp, deviceId, setDeviceId, setStudentPortalOpen } = useSecurity();

  const [email, setEmail] = useState('ananya@educrm.in');
  const [password, setPassword] = useState('EduCRM@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [showPolicyTester, setShowPolicyTester] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [verdict, setVerdict] = useState({ allowed: true, code: 'AUTHORIZED' });

  // Fetch REAL access verdict from backend (never hardcoded!)
  useEffect(() => {
    let active = true;
    fetch('/api/security/context', {
      headers: {
        'x-simulated-ip': simulatedIp,
        'x-device-id': deviceId,
        'x-user-role': 'counsellor',
      },
    })
      .then((r) => r.json())
      .then((res) => {
        if (active && res?.verdict) setVerdict(res.verdict);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [simulatedIp, deviceId]);

  const preCheckOk = Boolean(verdict?.allowed);
  const netBlocked = verdict?.code === 'NETWORK_DENIED';
  const devBlocked = verdict?.code === 'DEVICE_DENIED' || verdict?.code === 'DEVICE_REVOKED';
  const matchedNet = NETWORK_OPTIONS.find((n) => n.ip === simulatedIp);
  const networkName = matchedNet?.short || 'Office LAN';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError({
        code: err.code || 'LOGIN_ERROR',
        message: err.data?.reason || err.message || 'Sign in failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const fillAccount = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError(null);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col lg:grid lg:grid-cols-12 overflow-x-hidden bg-[#F1F5F9] dark:bg-[#0B0F19]">
      {/* Left Brand Showcase Panel — below sign-in form on mobile/tablet */}
      <div className="order-2 lg:order-1 relative flex lg:col-span-5 xl:col-span-6 flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#131C38] to-[#0B232E] p-5 sm:p-8 lg:px-10 lg:py-8 text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl"
        />

        <div className="relative z-10 hidden lg:block">
          <BrandLogo inverted />
        </div>

        <div className="relative z-10 max-w-lg space-y-4 sm:space-y-5 my-auto py-4 lg:py-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/15 px-3 py-1 text-[11px] font-medium text-indigo-200">
            TAWG Admission Workspace
          </span>

          <h1 className="text-2xl sm:text-3xl xl:text-[34px] font-bold tracking-tight leading-[1.18]">
            Unified Admission Counselling Platform
          </h1>
          <p className="text-[13px] leading-relaxed text-slate-300">
            Guide students from first enquiry to university enrollment across Online MBA, MCA, BBA, BCA, and B.Com programs from one secure workspace.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1 sm:pt-2">
            {[
              { icon: MessageSquareText, title: 'Omnichannel Desk', sub: 'Calls, WhatsApp, Email, Video & Walk-ins' },
              { icon: Lock, title: 'Protected Privacy', sub: 'Masked contacts & verified office access' },
              { icon: BadgeCheck, title: 'Guided Enrollment', sub: 'UGC-DEB verification & DEB-ID tracking' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-3.5"
                >
                  <Icon className="h-4 w-4 text-teal-300 mb-2" strokeWidth={1.75} />
                  <div className="text-xs font-semibold tracking-tight text-white">{item.title}</div>
                  <div className="text-[10px] leading-snug text-slate-400 mt-1">{item.sub}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Collapsible Workstation Pre-Check Strip */}
        <div className="relative z-10 mt-2 lg:mt-0 rounded-xl border border-white/12 bg-slate-950/45 backdrop-blur-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPolicyTester((v) => !v)}
            aria-expanded={showPolicyTester}
            className="flex w-full items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 text-left text-[11px] hover:bg-white/[0.03] transition"
          >
            <div className="flex items-center gap-2 min-w-0">
              {preCheckOk ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-red-400" />
              )}
              <span className="truncate font-medium text-slate-200">
                {preCheckOk ? 'Workstation Verified' : 'Access Policy Blocked'} • {networkName}{' '}
                <span className="font-mono text-slate-400">({deviceId})</span>
              </span>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
              <span className="hidden sm:inline">Test access policy</span>
              <span className="sm:hidden">Policy</span>
              <ChevronDown className={`h-3 w-3 transition-transform ${showPolicyTester ? 'rotate-180' : ''}`} />
            </span>
          </button>

          {showPolicyTester && (
            <div className="space-y-2.5 border-t border-white/10 px-4 py-3 text-[11px]">
              {/* Live 3-pill Security Pre-Check */}
              <div className="flex flex-wrap gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${netBlocked ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${netBlocked ? 'bg-red-400' : 'bg-emerald-400'}`} />
                  Office Network: {netBlocked ? 'Blocked' : 'Passed'}
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${devBlocked ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${devBlocked ? 'bg-red-400' : 'bg-emerald-400'}`} />
                  Registered PC: {devBlocked ? 'Blocked' : 'Passed'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                  Sign-in Ready
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="flex items-center gap-1 text-slate-400 mb-1 text-[10px]">
                  <Wifi className="h-3 w-3" /> Simulated Network
                </label>
                <select
                  value={simulatedIp}
                  onChange={(e) => {
                    setSimulatedIp(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-indigo-400 focus:outline-none"
                >
                  {NETWORK_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.ip}>
                      {opt.allowed ? opt.label : 'Home Wi-Fi (49.36.82.11 — Simulates 403)'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="flex items-center gap-1 text-slate-400 mb-1 text-[10px]">
                  <Laptop className="h-3 w-3" /> Managed Device
                </label>
                <select
                  value={deviceId}
                  onChange={(e) => {
                    setDeviceId(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-indigo-400 focus:outline-none"
                >
                  {DEVICE_OPTIONS.map((dev) => (
                    <option key={dev.id} value={dev.id}>
                      {dev.id === 'DEV-PERSONAL-99' ? 'DEV-PERSONAL-99 — Personal Laptop (Simulates 403)' : dev.label}
                    </option>
                  ))}
                </select>
              </div>
              </div>
              {!preCheckOk && (
                <button
                  type="button"
                  onClick={() => {
                    setSimulatedIp('10.24.0.15');
                    setDeviceId('DEV-GGN-01');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/20 transition"
                >
                  <RotateCcw className="h-3 w-3" /> Reset to Office LAN & DEV-GGN-01
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Sign-In Form Panel — rendered first on mobile/tablet */}
      <div className="order-1 lg:order-2 relative lg:col-span-7 xl:col-span-6 flex lg:min-h-[100dvh] flex-col justify-between p-4 sm:p-8 lg:px-10 lg:py-6">
        <div className="flex items-center justify-between gap-2 sm:gap-4 shrink-0 min-w-0">
          <div className="lg:hidden min-w-0 flex-1">
            <BrandLogo />
          </div>
          <div className="sm:hidden shrink-0 w-24">
            <ThemeSwitcher compact />
          </div>
          <div className="hidden sm:block ml-auto shrink-0 w-52">
            <ThemeSwitcher />
          </div>
        </div>

        <div className="mx-auto w-full max-w-md py-5 sm:py-4 space-y-4 sm:space-y-5 my-auto">
          <div className="space-y-1">
            <h2 className="text-[22px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Staff Sign In
            </h2>
            <p className="text-[13px] text-slate-500 dark:text-slate-400">
              Sign in with your assigned admission desk account.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-[#111827] space-y-3.5"
          >
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">{error.code}</div>
                  <div className="mt-0.5 opacity-90">{error.message}</div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Work Email ID
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@educrm.in"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 dark:focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-3.5 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#182132] dark:text-slate-100 dark:focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="lg:hidden flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] dark:border-slate-700 dark:bg-[#182132]">
              <span className="text-slate-600 dark:text-slate-300 font-mono truncate">{simulatedIp} • {deviceId}</span>
              <span className={`shrink-0 font-semibold ${preCheckOk ? 'text-emerald-600' : 'text-red-600'}`}>
                {preCheckOk ? 'Verified' : 'Blocked'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Accounts (1-Click Fill) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Quick Demo Accounts (1-Click Fill)
              </span>
              <span className="font-mono text-[10px] text-slate-400">Pass: EduCRM@2026</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {TEST_ACCOUNTS.map((acc) => {
                const selected = email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillAccount(acc)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-left transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500/70 dark:bg-indigo-950/35'
                        : 'border-slate-200/90 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${acc.dot}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {acc.role} — {acc.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {acc.access}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 truncate">
                          {acc.email}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                      Fill
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-center text-[11px] text-slate-400 dark:text-slate-500">
          <button
            type="button"
            onClick={() => setStudentPortalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            I&apos;m a student — Compare UGC-DEB Programs
          </button>
          <span>Authorized TAWG staff only • Managed workstation access</span>
        </div>
      </div>
    </div>
  );
}
