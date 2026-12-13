import { Check, ClipboardCheck, Clock, Hourglass, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { KANBAN_ORDER, STATUS_LABEL, type KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";

/** Ikon & warna tiap status (selaras dengan StatusBadge). */
const STATUS_STYLE: Record<KanbanColumn, { icon: LucideIcon; tile: string; value: string }> = {
  ANTRE: { icon: Clock, tile: "bg-neutral-soft text-muted", value: "text-ink" },
  TUNGGU_ACC: { icon: Hourglass, tile: "bg-orange-soft text-orange-strong", value: "text-orange-strong" },
  DIKERJAKAN: { icon: Wrench, tile: "bg-info-soft text-info-strong", value: "text-info-strong" },
  SELESAI: { icon: ClipboardCheck, tile: "bg-success-soft text-success-strong", value: "text-success-strong" },
  LUNAS: { icon: Check, tile: "bg-success-strong text-white", value: "text-success-strong" },
};

/** Keterangan periode tiap status (Lunas dihitung per tanggal, lainnya saat ini). */
const PERIOD_NOTE: Record<KanbanColumn, string> = {
  ANTRE: "saat ini",
  TUNGGU_ACC: "saat ini",
  DIKERJAKAN: "saat ini",
  SELESAI: "belum bayar",
  LUNAS: "hari ini",
};

/**
 * Lebar kotak di HP: 3 kotak di baris pertama, 2 kotak di baris kedua,
 * supaya kelima status terlihat tanpa menggeser dan teks tidak dikecilkan.
 */
const MOBILE_SPAN = ["col-span-2", "col-span-2", "col-span-2", "col-span-3", "col-span-3"];

/**
 * Ringkasan jumlah WORK ORDER per status.
 * - HP: kotak 3 + 2 (ikon, angka, label).
 * - Tablet: 5 kolom (ikon di atas).
 * - Desktop (≥ 1280px): 5 kolom mendatar dengan garis pemisah.
 */
export function StatusSummary({ counts, isToday }: { counts: Record<KanbanColumn, number>; isToday: boolean }) {
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-heading text-base font-bold text-ink">Status Work Order</h2>
        <p className="text-xs text-muted">Jumlah WO · Lunas = dibayar {isToday ? "hari ini" : "pada tanggal ini"}</p>
      </div>
      <ul className="grid grid-cols-6 gap-2 md:grid-cols-5 md:gap-3 xl:gap-0 xl:divide-x xl:divide-border">
        {KANBAN_ORDER.map((status, index) => {
          const style = STATUS_STYLE[status];
          const Icon = style.icon;
          const note = status === "LUNAS" && !isToday ? "tanggal ini" : PERIOD_NOTE[status];
          return (
            <li key={status} className={cx("min-w-0 md:col-span-1", MOBILE_SPAN[index])}>
              <Link
                href="/work-order"
                aria-label={`${STATUS_LABEL[status]}: ${counts[status]} WO (${note})`}
                className="flex h-full min-h-11 flex-col items-center gap-1.5 rounded-control border border-border px-1.5 py-3 text-center transition-colors hover:bg-canvas xl:flex-row xl:gap-3 xl:border-0 xl:px-3 xl:py-1 xl:text-left 2xl:px-5"
              >
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-full xl:size-11", style.tile)}>
                  <Icon className="size-5" strokeWidth={status === "LUNAS" ? 3 : 2} aria-hidden />
                </span>
                {/* HP/tablet: angka, label, keterangan. Desktop: label, angka, keterangan. */}
                <span className="flex min-w-0 flex-col items-center xl:items-start">
                  <span className="order-2 text-[13px] leading-tight font-semibold text-ink md:text-sm xl:order-1 xl:whitespace-nowrap">{STATUS_LABEL[status]}</span>
                  <span className={cx("order-1 font-heading text-2xl leading-tight font-extrabold xl:order-2", style.value)}>
                    {counts[status]}
                    <span className="sr-only"> WO</span>
                  </span>
                  <span className="order-3 mt-0.5 text-[11px] leading-tight text-muted" aria-hidden>
                    {note}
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
