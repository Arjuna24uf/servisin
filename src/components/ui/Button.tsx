import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Gaya tombol. `primary` = aksi utama (oranye), `secondary` = garis teal. */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-orange-strong text-white hover:bg-orange-strong-hover shadow-sm",
  secondary: "border border-teal-strong text-teal-strong bg-surface hover:bg-teal-soft",
  ghost: "text-ink hover:bg-neutral-soft",
  danger: "bg-danger-strong text-white hover:bg-danger-strong-hover",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
};

/**
 * Class CSS tombol. Dipakai juga untuk `<Link>` yang tampil seperti tombol.
 */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cx(
    "inline-flex items-center justify-center rounded-control font-semibold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-60",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Tampilkan spinner dan kunci tombol (mencegah klik dobel). */
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
};

/**
 * Tombol standar SERVISIN dengan status loading.
 */
export function Button({ variant = "primary", size = "md", loading = false, loadingText, icon, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClasses(variant, size, className)} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
