"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "@/lib/cx";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label: string;
  /** Pesan error di bawah input. Ada isinya = status error. */
  error?: string;
  /** Status valid (garis hijau + centang). */
  valid?: boolean;
  /** Status loading (mis. sedang cek data ke server). */
  loading?: boolean;
  hint?: string;
  /** Ikon di kiri input. */
  leadingIcon?: ReactNode;
  /** Elemen di kanan input, mis. tombol lihat password. */
  trailing?: ReactNode;
};

/**
 * Input teks dengan 6 status PRD: normal, fokus, valid, error, nonaktif, loading.
 * Tempat pesan error selalu disediakan supaya layout tidak loncat.
 */
export function TextField({ label, error, valid, loading, hint, leadingIcon, trailing, className, id, disabled, ...rest }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-pesan`;
  const state = error ? "error" : valid ? "valid" : "normal";

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div
        className={cx(
          "flex h-11 items-center gap-2 rounded-control border bg-surface px-3 transition-colors",
          "focus-within:ring-3 focus-within:ring-teal/20",
          state === "error" && "border-danger focus-within:border-danger focus-within:ring-danger/15",
          state === "valid" && "border-success focus-within:border-success",
          state === "normal" && "border-border hover:border-border-strong focus-within:border-teal",
          disabled && "cursor-not-allowed bg-neutral-soft opacity-70",
        )}
      >
        {leadingIcon && <span className="text-muted [&>svg]:size-4.5">{leadingIcon}</span>}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={state === "error" || undefined}
          aria-describedby={messageId}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-placeholder focus-visible:outline-none disabled:cursor-not-allowed"
          {...rest}
        />
        {loading && <Loader2 className="size-4 animate-spin text-muted" aria-label="Memeriksa" />}
        {!loading && state === "valid" && <CheckCircle2 className="size-4.5 text-success-strong" aria-hidden />}
        {!loading && state === "error" && <AlertCircle className="size-4.5 text-danger-strong" aria-hidden />}
        {trailing}
      </div>
      <p id={messageId} className={cx("min-h-5 text-[13px] leading-5", error ? "text-danger-strong" : "text-muted")} role={error ? "alert" : undefined}>
        {error ?? hint ?? ""}
      </p>
    </div>
  );
}
