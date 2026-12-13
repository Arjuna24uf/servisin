import { STATUS_LABEL, type KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";

/** Warna badge status sesuai docs/DESIGN_SYSTEM.md (semua lolos kontras AA). */
const STATUS_CLASSES: Record<KanbanColumn | "DIBATALKAN", string> = {
  ANTRE: "bg-neutral-soft text-ink",
  TUNGGU_ACC: "bg-orange-soft text-orange-strong",
  DIKERJAKAN: "bg-info-soft text-info-strong",
  SELESAI: "bg-success-soft text-success-strong",
  LUNAS: "bg-primary text-white",
  DIBATALKAN: "bg-danger-soft text-danger-strong",
};

/**
 * Badge status work order. Selalu memakai teks (bukan warna saja) agar
 * tetap terbaca oleh pengguna buta warna.
 */
export function StatusBadge({ status, className }: { status: KanbanColumn | "DIBATALKAN"; className?: string }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS_CLASSES[status], className)}>
      {STATUS_LABEL[status]}
    </span>
  );
}
