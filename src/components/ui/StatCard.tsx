import { TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Perbandingan dengan hari sebelumnya. */
export type StatTrend = { label: string; direction: "up" | "down" | "flat" };

type StatCardProps = {
  label: string;
  value: string;
  icon: ReactNode;
  /** Warna kotak ikon. */
  tone?: "teal" | "orange" | "info" | "success";
  trend?: StatTrend;
  /** Konten tambahan di bawah nilai, mis. progress bar. */
  footer?: ReactNode;
  className?: string;
};

const TONE_CLASSES = {
  teal: "bg-teal-soft text-teal-strong",
  orange: "bg-orange-soft text-orange-strong",
  info: "bg-info-soft text-info-strong",
  success: "bg-success-soft text-success-strong",
} as const;

/**
 * Kartu angka ringkasan (KPI) di dashboard.
 */
export function StatCard({ label, value, icon, tone = "teal", trend, footer, className }: StatCardProps) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-3 rounded-card border border-border/70 bg-surface p-4 shadow-card", className)}>
      <div className="flex items-center gap-3">
        <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl [&>svg]:size-5", TONE_CLASSES[tone])}>{icon}</span>
        <p className="text-sm font-medium text-muted">{label}</p>
      </div>
      <p className="tabular font-heading text-2xl font-extrabold tracking-tight text-ink">{value}</p>
      {trend && (
        <p
          className={cx(
            "flex items-center gap-1 text-xs font-semibold",
            trend.direction === "up" && "text-success-strong",
            trend.direction === "down" && "text-danger-strong",
            trend.direction === "flat" && "text-muted",
          )}
        >
          {trend.direction === "up" && <TrendingUp className="size-3.5" aria-hidden />}
          {trend.direction === "down" && <TrendingDown className="size-3.5" aria-hidden />}
          {trend.label}
        </p>
      )}
      {footer}
    </div>
  );
}
