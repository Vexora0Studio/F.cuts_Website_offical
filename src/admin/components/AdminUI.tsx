import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function AdminCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#0b0c10] shadow-sm dark:shadow-none ${className}`}
    >
      {children}
    </div>
  );
}

export function StatusTag({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'cyan' | 'blue' | 'emerald' | 'amber' | 'rose' | 'neutral';
}) {
  const map: Record<string, string> = {
    cyan: 'bg-[#00E5FF]/12 text-[#007D91] dark:text-[#00E5FF] border-[#00E5FF]/35',
    blue: 'bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/30',
    emerald: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    amber: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30',
    rose: 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/30',
    neutral: 'bg-neutral-100 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-white/15',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${map[tone]}`}
    >
      {label}
    </span>
  );
}

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] text-neutral-900 dark:text-white shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-neutral-200 dark:border-white/10 bg-white/95 dark:bg-[#0b0c10]/95">
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg">{title}</h3>
            {subtitle && <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-white/15 flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = true,
  requireDoubleConfirm = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  requireDoubleConfirm?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  const [checked, setChecked] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setChecked(false);
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80"
      onClick={onCancel}
      role="alertdialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] p-6 text-neutral-900 dark:text-white shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              danger
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                : 'bg-[#00E5FF]/15 text-[#007D91] dark:text-[#00E5FF] border border-[#00E5FF]/30'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base">{title}</h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        {requireDoubleConfirm && (
          <label className="flex items-center gap-2.5 text-xs font-semibold p-3 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="accent-[#00E5FF] w-4 h-4"
            />
            <span>I verify this Super Admin operation and understand it cannot be undone automatically.</span>
          </label>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy || (requireDoubleConfirm && !checked)}
            onClick={handleConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              danger
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-[#00E5FF] hover:bg-[#00c4db] text-[#050505]'
            }`}
          >
            {busy ? '...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const inputClass =
  'w-full rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#050505] px-3 py-2 text-xs sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:border-[#00E5FF] focus:outline-none';

export const labelClass = 'block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5';
