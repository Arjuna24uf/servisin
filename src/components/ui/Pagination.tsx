import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { pageNumbers } from "@/lib/pagination";
import { cx } from "@/lib/cx";

type PaginationProps = {
  page: number;
  pageCount: number;
  /** URL untuk nomor halaman tertentu. */
  hrefFor: (page: number) => string;
};

const ITEM = "grid size-11 place-items-center rounded-control text-sm font-semibold transition-colors";

/**
 * Navigasi nomor halaman (gaya referensi Gudang: halaman aktif oranye).
 * Tidak tampil bila hanya ada satu halaman.
 */
export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  const arrow = (target: number, label: string, icon: ReactNode) =>
    target < 1 || target > pageCount ? (
      <span className={cx(ITEM, "text-placeholder")} aria-hidden>
        {icon}
      </span>
    ) : (
      <Link href={hrefFor(target)} aria-label={label} className={cx(ITEM, "text-ink hover:bg-neutral-soft")}>
        {icon}
      </Link>
    );

  return (
    <nav aria-label="Halaman" className="flex items-center gap-1">
      {arrow(page - 1, "Halaman sebelumnya", <ChevronLeft className="size-4.5" aria-hidden />)}
      {pageNumbers(page, pageCount).map((item, index) =>
        item === "…" ? (
          <span key={`gap-${index}`} className="w-6 text-center text-sm text-muted" aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-label={`Halaman ${item}`}
            aria-current={item === page ? "page" : undefined}
            className={cx(ITEM, item === page ? "bg-orange-strong text-white shadow-sm" : "text-ink hover:bg-neutral-soft")}
          >
            {item}
          </Link>
        ),
      )}
      {arrow(page + 1, "Halaman berikutnya", <ChevronRight className="size-4.5" aria-hidden />)}
    </nav>
  );
}
