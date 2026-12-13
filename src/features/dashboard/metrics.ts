/**
 * Definisi angka operasional Beranda. Satu tempat supaya hitungan "mobil"
 * dan hitungan "work order" tidak tercampur.
 *
 * Istilah:
 * - Mobil di bengkel  = jumlah KENDARAAN BERBEDA yang punya WO belum lunas dan
 *                       belum batal (mobil yang secara fisik masih di bengkel).
 * - WO aktif          = WO berstatus Antre, Tunggu ACC, atau Dikerjakan.
 * - WO siap dibayar   = WO berstatus Selesai yang belum dibayar.
 */

import type { KanbanColumn } from "@/domain/work-order/status";

/** Data minimum satu WO yang mobilnya masih di bengkel. */
export type OpenWorkOrder = { vehicleId: string; column: KanbanColumn };

/** Hasil ringkasan kondisi bengkel saat ini. */
export type WorkshopSnapshot = {
  /** Jumlah mobil berbeda (bukan jumlah WO). */
  vehiclesInWorkshop: number;
  /** Jumlah WO Antre + Tunggu ACC + Dikerjakan. */
  activeWorkOrders: number;
  /** Jumlah WO Selesai yang belum dibayar. */
  readyToPayWorkOrders: number;
  /** Jumlah WO per status untuk empat kolom "saat ini" (tanpa Lunas). */
  openCounts: Record<Exclude<KanbanColumn, "LUNAS">, number>;
};

const ACTIVE_COLUMNS: readonly KanbanColumn[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN"];

/**
 * Hitung kondisi bengkel saat ini dari daftar WO yang mobilnya masih ada.
 * WO berstatus Lunas diabaikan karena mobilnya sudah pulang.
 */
export function summarizeWorkshop(workOrders: readonly OpenWorkOrder[]): WorkshopSnapshot {
  const openCounts = { ANTRE: 0, TUNGGU_ACC: 0, DIKERJAKAN: 0, SELESAI: 0 };
  const vehicles = new Set<string>();
  for (const workOrder of workOrders) {
    if (workOrder.column === "LUNAS") continue;
    openCounts[workOrder.column] += 1;
    vehicles.add(workOrder.vehicleId);
  }
  let activeWorkOrders = 0;
  for (const column of ACTIVE_COLUMNS) activeWorkOrders += openCounts[column as keyof typeof openCounts];
  return { vehiclesInWorkshop: vehicles.size, activeWorkOrders, readyToPayWorkOrders: openCounts.SELESAI, openCounts };
}

/** Tingkat bahaya stok. */
export type StockSeverity = "kritis" | "menipis";

/**
 * Tingkat bahaya stok yang sudah <= minimum: "kritis" bila stok habis atau
 * tinggal separuh minimum ke bawah, selain itu "menipis".
 */
export function stockSeverity(stock: number, minStock: number): StockSeverity {
  return stock <= 0 || stock <= minStock / 2 ? "kritis" : "menipis";
}

/** Empat tahap pengerjaan yang ditampilkan sebagai progress. */
export const PROGRESS_STEPS = 4;

/**
 * Tahap pengerjaan (1–4) sebuah WO untuk indikator progress.
 * Antre = 1, Tunggu ACC = 2, Dikerjakan = 3, Selesai/Lunas = 4.
 */
export function progressStep(column: KanbanColumn): number {
  const steps: Record<KanbanColumn, number> = { ANTRE: 1, TUNGGU_ACC: 2, DIKERJAKAN: 3, SELESAI: 4, LUNAS: 4 };
  return steps[column];
}
