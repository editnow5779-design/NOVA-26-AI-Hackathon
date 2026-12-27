import React from 'react';
import { X, CheckCircle2, AlertTriangle, ShieldAlert, Info } from 'lucide-react';
import { useSecurity } from '../../context/SecurityContext.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useSecurity();

  if (!toasts.length) return null;

  const styles = {
    success: { icon: CheckCircle2, iconCls: 'text-emerald-600 dark:text-emerald-400', bar: 'border-l-emerald-500' },
    warning: { icon: AlertTriangle, iconCls: 'text-amber-600 dark:text-amber-400', bar: 'border-l-amber-500' },
    danger: { icon: ShieldAlert, iconCls: 'text-red-600 dark:text-red-400', bar: 'border-l-red-500' },
    info: { icon: Info, iconCls: 'text-indigo-600 dark:text-indigo-400', bar: 'border-l-indigo-500' },
  };

  return (
    <div className="dpdp-print-hide fixed bottom-24 sm:bottom-20 left-3 right-3 sm:left-auto sm:right-5 z-[60] flex sm:w-full sm:max-w-sm flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const st = styles[t.type] || styles.info;
        const Icon = st.icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border border-l-[3px] border-slate-200 bg-white p-3 shadow-popover dark:border-slate-700 dark:bg-[#1E293B] ${st.bar}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${st.iconCls}`} strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.title}</div>
              {t.message && <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{t.message}</div>}
            </div>
            <button onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
