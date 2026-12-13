import { Check, CheckCircle2, Clock, Hourglass, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { KANBAN_ORDER, STATUS_LABEL, type KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";

/** Gaya ikon & angka tiap status WO mengikuti referensi visual Model A. */
const STATUS_STYLE: Record<KanbanColumn, { icon: LucideIcon; iconWrap: string; value: string }> = {
  ANTRE: { icon: Clock, iconWrap: "bg-neutral-soft text-ink/75", value: "text-ink" },
  TUNGGU_ACC: { icon: Hourglass, iconWrap: "bg-orange-soft text-[#d96c0e]", value: "text-[#d96c0e]" },
  DIKERJAKAN: { icon: Wrench, iconWrap: "bg-info-soft text-info-strong", value: "text-info-strong" },
  SELESAI: { icon: CheckCircle2, iconWrap: "bg-success-soft text-success-strong", value: "text-success-strong" },
  LUNAS: { icon: Check, iconWrap: "bg-[#1a8a4c] text-white shadow-xs", value: "text-success-strong" },
};

/** Keterangan periode tiap status untuk aksesibilitas dan tooltip. */
const PERIOD_NOTE: Record<KanbanColumn, string> = {
  ANTRE: "saat ini",
  TUNGGU_ACC: "saat ini",
  DIKERJAKAN: "saat ini",
  SELESAI: "belum bayar",
  LUNAS: "hari ini",
};

/** Lebar kotak di HP: 3 kotak di baris pertama + 2 kotak di baris kedua. */
const MOBILE_SPAN = ["col-span-2", "col-span-2", "col-span-2", "col-span-3", "col-span-3"];

/**
 * Strip ringkas 5 status Work Order bergaya persis referensi Model A:
 * Antre · Tunggu ACC · Dikerjakan · Selesai · Lunas dalam satu baris bersih.
 */
export function StatusSummary({ counts, isToday }: { counts: Record<KanbanColumn, number>; isToday: boolean }) {
  return (
    <Card className="p-2.5 sm:p-3 md:px-2 md:py-3">
      <h2 className="sr-only">Status Work Order</h2>
      <ul className="grid grid-cols-6 gap-2 md:grid-cols-5 md:gap-0 md:divide-x md:divide-border/80">
        {KANBAN_ORDER.map((status, index) => {
          const style = STATUS_STYLE[status];
          const Icon = style.icon;
          const note = status === "LUNAS" && !isToday ? "tanggal ini" : PERIOD_NOTE[status];
          return (
            <li key={status} className={cx("min-w-0 md:col-span-1", MOBILE_SPAN[index])}>
              <Link
                href="/work-order"
                aria-label={`${STATUS_LABEL[status]}: ${counts[status]} WO (${note})`}
                title={`${STATUS_LABEL[status]} (${note})`}
                className="flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-control border border-border/70 bg-canvas/35 px-2 py-2.5 text-center transition-colors hover:border-teal/40 hover:bg-canvas md:rounded-none md:border-0 md:bg-transparent md:px-2 md:py-2 md:hover:bg-canvas/70 lg:flex-row lg:gap-3 lg:px-3 lg:py-1.5 lg:text-left"
              >
                <span className={cx("grid size-9 shrink-0 place-items-center rounded-[10px] lg:size-10", style.iconWrap)}>
                  <Icon className="size-4.5 lg:size-5" strokeWidth={status === "LUNAS" ? 3 : 2.1} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col items-center lg:items-start">
                  <span className="text-[12px] leading-tight font-semibold text-muted md:whitespace-nowrap lg:text-[13px]">
                    {STATUS_LABEL[status]}
                  </span>
                  <span className={cx("tabular font-heading text-xl leading-tight font-extrabold lg:text-[26px]", style.value)}>
                    {counts[status]}
                    <span className="sr-only"> WO</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
