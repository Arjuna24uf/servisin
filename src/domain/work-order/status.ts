/**
 * Aturan status work order (PRD 4.4 E) dan pengelompokan kolom kanban.
 */

import { TransisiStatusTidakSahError } from "../errors";

/** Status pengerjaan (sama dengan enum WorkStatus di database). */
export type WorkStatus = "ANTRE" | "TUNGGU_ACC" | "DIKERJAKAN" | "SELESAI" | "DIBATALKAN";

/** Status pembayaran (sama dengan enum PaymentStatus di database). */
export type PaymentStatus = "BELUM_BAYAR" | "LUNAS";

/** Lima kolom kanban yang tampil di UI. */
export type KanbanColumn = "ANTRE" | "TUNGGU_ACC" | "DIKERJAKAN" | "SELESAI" | "LUNAS";

/** Label Bahasa Indonesia untuk setiap kolom/status. */
export const STATUS_LABEL: Record<KanbanColumn | "DIBATALKAN", string> = {
  ANTRE: "Antre",
  TUNGGU_ACC: "Tunggu ACC",
  DIKERJAKAN: "Dikerjakan",
  SELESAI: "Selesai",
  LUNAS: "Lunas",
  DIBATALKAN: "Dibatalkan",
};

/** Urutan kolom kanban dari kiri ke kanan. */
export const KANBAN_ORDER: readonly KanbanColumn[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN", "SELESAI", "LUNAS"];

const ALLOWED_TRANSITIONS: Record<WorkStatus, readonly WorkStatus[]> = {
  ANTRE: ["TUNGGU_ACC", "DIBATALKAN"],
  TUNGGU_ACC: ["DIKERJAKAN", "DIBATALKAN"],
  DIKERJAKAN: ["SELESAI", "DIBATALKAN"],
  SELESAI: [],
  DIBATALKAN: [],
};

/**
 * Apakah perpindahan status diizinkan.
 */
export function canTransition(from: WorkStatus, to: WorkStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Pastikan perpindahan status sah.
 *
 * @throws TransisiStatusTidakSahError
 */
export function assertTransition(from: WorkStatus, to: WorkStatus): void {
  if (!canTransition(from, to)) {
    throw new TransisiStatusTidakSahError(STATUS_LABEL[from], STATUS_LABEL[to]);
  }
}

/**
 * Tentukan kolom kanban sebuah WO. WO masuk kolom "Lunas" hanya bila
 * pengerjaannya selesai DAN pembayarannya sudah tercatat.
 * WO yang dibatalkan tidak tampil di kanban (null).
 */
export function toKanbanColumn(workStatus: WorkStatus, paymentStatus: PaymentStatus): KanbanColumn | null {
  if (workStatus === "DIBATALKAN") return null;
  if (workStatus === "SELESAI" && paymentStatus === "LUNAS") return "LUNAS";
  return workStatus;
}
