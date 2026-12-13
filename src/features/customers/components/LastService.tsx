import { formatDayMonthYear } from "@/domain/dates";

/**
 * Tanggal servis terakhir ("13 Des 2026") atau keterangan belum pernah servis.
 */
export function LastService({ date }: { date: Date | null }) {
  return date ? <>{formatDayMonthYear(date)}</> : <span className="text-muted italic">Belum pernah</span>;
}
