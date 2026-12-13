import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Gaya tombol. `primary` = aksi utama (oranye), `secondary` = garis teal. */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-linear-to-b from-[#f08b26] to-[#df7110] text-white [text-shadow:0_1px_1px_rgb(120_48_0/0.25)] hover:from-[#e67e19] hover:to-[#cf6409] shadow-[0_3px_12px_rgb(234_125_24/0.30),inset_0_1px_0_rgb(255_255_255/0.25)]",
  secondary:
    "border-[1.5px] border-teal/75 text-primary bg-surface shadow-[0_1px_3px_rgb(13_59_64/0.06)] hover:border-teal-strong hover:bg-teal-soft/60",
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
