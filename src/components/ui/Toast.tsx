"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Jenis notifikasi singkat. */
export type ToastTone = "success" | "error" | "warning" | "info";

type ToastItem = { id: number; tone: ToastTone; message: string };

type ToastContextValue = { showToast: (message: string, tone?: ToastTone) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLE: Record<ToastTone, { icon: typeof Info; className: string }> = {
  success: { icon: CheckCircle2, className: "border-success/40 [&_svg.tone]:text-success-strong" },
  error: { icon: XCircle, className: "border-danger/40 [&_svg.tone]:text-danger-strong" },
  warning: { icon: AlertTriangle, className: "border-warning/60 [&_svg.tone]:text-warning-strong" },
  info: { icon: Info, className: "border-info/40 [&_svg.tone]:text-info-strong" },
};

/** Lama toast tampil sebelum hilang sendiri. */
const TOAST_DURATION_MS = 4000;

/**
 * Penyedia toast untuk seluruh aplikasi. Pesan dibacakan pembaca layar lewat
 * `aria-live`.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list.slice(-2), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96">
        {toasts.map((toast) => {
          const { icon: Icon, className } = TONE_STYLE[toast.tone];
          return (
            <div
              key={toast.id}
              role="status"
              className={cx("pointer-events-auto flex w-full items-start gap-3 rounded-control border bg-surface p-3 text-sm text-ink shadow-card [animation:toast-in_.2s_ease-out]", className)}
            >
              <Icon className="tone mt-0.5 size-5 shrink-0" aria-hidden />
              <p className="flex-1">{toast.message}</p>
              <button type="button" onClick={() => dismiss(toast.id)} className="text-muted hover:text-ink" aria-label="Tutup notifikasi">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Ambil fungsi `showToast` dari ToastProvider.
 *
 * @throws Error bila dipakai di luar ToastProvider.
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return context;
}
