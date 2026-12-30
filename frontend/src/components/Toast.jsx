import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-[var(--br-confirmed-badge)] shrink-0" />,
          error: <XCircle className="w-4 h-4 text-[var(--br-missing-badge)] shrink-0" />,
          info: <Info className="w-4 h-4 text-[var(--br-unclear-badge)] shrink-0" />,
        };
        return (
          <div
            key={toast.id}
            className="pointer-events-auto animate-toast-in flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[var(--br-surface)] border border-[var(--br-border-strong)] shadow-xl text-xs sm:text-sm font-medium text-[var(--br-text)]"
          >
            {iconMap[toast.type] || iconMap.info}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded-lg text-[var(--br-text-muted)] hover:text-[var(--br-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
