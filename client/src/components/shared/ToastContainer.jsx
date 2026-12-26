import React from 'react';
import { X, CheckCircle2, AlertTriangle, ShieldAlert, Info } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useSecurity();

  if (!toasts.length) return null;

  const styles = {
    success: { box: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-50', icon: CheckCircle2, iconCls: 'text-emerald-400' },
    warning: { box: 'bg-amber-950/95 border-amber-500/40 text-amber-50', icon: AlertTriangle, iconCls: 'text-amber-400' },
    danger: { box: 'bg-red-950/95 border-red-500/50 text-red-50', icon: ShieldAlert, iconCls: 'text-red-400' },
    info: { box: 'bg-slate-900/95 border-slate-700 text-slate-50', icon: Info, iconCls: 'text-indigo-400' },
  };

  return (
    <div className="dpdp-print-hide fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const st = styles[t.type] || styles.info;
        const Icon = st.icon;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 shadow-elevated backdrop-blur-sm ${st.box}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${st.iconCls}`} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold">{t.title}</div>
              {t.message && <div className="mt-0.5 text-[11px] opacity-90 leading-snug">{t.message}</div>}
            </div>
            <button onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
