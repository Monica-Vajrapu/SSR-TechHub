import { AlertCircle, CheckCircle2, Lock, X } from 'lucide-react';
import { useEffect } from 'react';

export interface AlertPopupProps {
  open: boolean;
  variant?: 'error' | 'warning' | 'payment' | 'success';
  title: string;
  message: string;
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onClose: () => void;
}

export function AlertPopup({
  open,
  variant = 'error',
  title,
  message,
  primaryLabel = 'OK',
  onPrimary,
  secondaryLabel,
  onClose,
}: AlertPopupProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const styles =
    variant === 'error'
      ? {
          ring: 'border-red-200',
          iconBg: 'bg-red-100 text-red-600',
          btn: 'bg-red-600 hover:bg-red-700 text-white',
          Icon: AlertCircle,
        }
      : variant === 'warning'
        ? {
            ring: 'border-amber-200',
            iconBg: 'bg-amber-100 text-amber-700',
            btn: 'bg-amber-600 hover:bg-amber-700 text-white',
            Icon: AlertCircle,
          }
        : variant === 'payment'
          ? {
              ring: 'border-teal-200',
              iconBg: 'bg-cyan-100 text-[#007285]',
              btn: 'bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] hover:brightness-105 text-white',
              Icon: Lock,
            }
          : {
              ring: 'border-emerald-200',
              iconBg: 'bg-emerald-100 text-emerald-700',
              btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
              Icon: CheckCircle2,
            };

  const Icon = styles.Icon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ssr-alert-title"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-sm rounded-2xl bg-white border ${styles.ring} shadow-2xl p-5 sm:p-6 space-y-4 popup-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close alert"
          className="absolute top-3 right-3 h-8 w-8 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 flex items-center justify-center transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3
              id="ssr-alert-title"
              className="font-display text-base font-bold text-slate-900 leading-snug"
            >
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          {secondaryLabel && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              {secondaryLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (onPrimary) {
                onPrimary();
              } else {
                onClose();
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${styles.btn}`}
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
