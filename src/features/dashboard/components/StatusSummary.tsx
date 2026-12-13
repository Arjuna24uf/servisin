import { Check, ClipboardCheck, Clock, Hourglass, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { KANBAN_ORDER, STATUS_LABEL, type KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";

/** Ikon & warna tiap status (sama dengan referensi UI dan StatusBadge). */
const STATUS_STYLE: Record<KanbanColumn, { icon: LucideIcon; tile: string; value: string }> = {
  ANTRE: { icon: Clock, tile: "bg-neutral-soft text-muted", value: "text-ink" },
  TUNGGU_ACC: { icon: Hourglass, tile: "bg-orange-soft text-orange-strong", value: "text-orange-strong" },
  DIKERJAKAN: { icon: Wrench, tile: "bg-info-soft text-info-strong", value: "text-info-strong" },
  SELESAI: { icon: ClipboardCheck, tile: "bg-success-soft text-success-strong", value: "text-success-strong" },
  LUNAS: { icon: Check, tile: "bg-success-strong text-white", value: "text-success-strong" },
};

/**
 * Ringkasan jumlah WO per status dalam satu kartu (5 kolom). Di layar kecil
 * urutannya ikon, angka, label (angka tetap sejajar walau label dua baris);
 * di desktop ikon di kiri, label di atas angka seperti referensi.
 */
export function StatusSummary({ counts }: { counts: Record<KanbanColumn, number> }) {
  return (
    <Card className="px-2 py-4 sm:px-4 xl:py-5">
      <h2 className="sr-only">Jumlah work order per status</h2>
      <ul className="grid grid-cols-5 xl:divide-x xl:divide-border">
        {KANBAN_ORDER.map((status) => {
          const style = STATUS_STYLE[status];
          const Icon = style.icon;
          return (
            <li key={status} className="min-w-0">
              <Link
                href="/work-order"
                className="flex h-full flex-col items-center gap-1.5 rounded-control px-1 py-1 text-center transition-colors hover:bg-canvas xl:flex-row xl:gap-3 xl:px-5 xl:text-left"
              >
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-full xl:size-11", style.tile)}>
                  <Icon className="size-5" strokeWidth={status === "LUNAS" ? 3 : 2} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col-reverse xl:flex-col xl:gap-0.5">
                  <span className="text-[11px] leading-tight font-semibold text-ink sm:text-xs lg:text-sm">{STATUS_LABEL[status]}</span>
                  <span className={cx("font-heading text-xl font-extrabold lg:text-2xl", style.value)}>{counts[status]}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
