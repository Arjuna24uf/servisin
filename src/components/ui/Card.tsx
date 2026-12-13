import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type CardProps = { children: ReactNode; className?: string; as?: "section" | "div" | "article" };

/**
 * Kartu putih membulat dengan bayangan lembut (dasar semua panel).
 */
export function Card({ children, className, as: Tag = "section" }: CardProps) {
  return <Tag className={cx("rounded-card border border-border/70 bg-surface p-4 shadow-card md:p-5", className)}>{children}</Tag>;
}

type CardHeaderProps = { title: string; icon?: ReactNode; action?: ReactNode; subtitle?: string };

/**
 * Judul kartu dengan ikon dan aksi opsional di kanan.
 */
export function CardHeader({ title, icon, action, subtitle }: CardHeaderProps) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && <span className="text-teal-strong [&>svg]:size-5">{icon}</span>}
        <div>
          <h2 className="font-heading text-base font-bold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
