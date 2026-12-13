import type { ReactNode } from "react";

type PageHeaderProps = { title: string; subtitle?: string; actions?: ReactNode; badge?: ReactNode };

/**
 * Judul halaman + subjudul + tombol aksi di kanan.
 */
export function PageHeader({ title, subtitle, actions, badge }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
