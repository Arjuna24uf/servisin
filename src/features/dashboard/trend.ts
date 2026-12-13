/**
 * Perbandingan angka hari ini dengan hari sebelumnya untuk kartu KPI.
 */

import type { StatTrend } from "@/components/ui/StatCard";

const percentFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/**
 * Buat label perbandingan, mis. "+12,6% dari kemarin".
 * Bila hari sebelumnya 0, persentase tidak bermakna, jadi tampilkan teks biasa.
 */
export function compareWithPrevious(current: number, previous: number, previousLabel = "kemarin"): StatTrend {
  if (previous === 0) {
    return current === 0
      ? { direction: "flat", label: `Sama dengan ${previousLabel}` }
      : { direction: "up", label: `${previousLabel[0].toUpperCase()}${previousLabel.slice(1)} belum ada data` };
  }
  const change = ((current - previous) / previous) * 100;
  if (change === 0) return { direction: "flat", label: `Sama dengan ${previousLabel}` };
  const sign = change > 0 ? "+" : "−";
  return { direction: change > 0 ? "up" : "down", label: `${sign}${percentFormatter.format(Math.abs(change))}% dari ${previousLabel}` };
}

/**
 * Persentase pencapaian target (0–100, dibulatkan ke bawah).
 */
export function targetProgress(revenue: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.floor((revenue / target) * 100));
}
