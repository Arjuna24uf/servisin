/**
 * Validasi dan perhitungan aturan bisnis Work Order (Phase 3).
 * Memakai custom error dari `src/domain/errors` agar pesan di form & server konsisten.
 */

import { StokTidakCukupError, ValidasiError } from "@/domain/errors";
import { assertTransition, type WorkStatus } from "@/domain/work-order/status";

/** Input mentah saat membuat Work Order baru. */
export type RawCreateWorkOrderInput = {
  vehicleId: string;
  mechanicId?: string | null;
  odometer: string | number;
  complaint: string;
  notes?: string | null;
};

/** Hasil validasi input pembuatan Work Order. */
export type ValidatedCreateWorkOrderInput = {
  vehicleId: string;
  mechanicId: string | null;
  odometer: number;
  complaint: string;
  notes: string | null;
};

/**
 * Validasi input pembuatan Work Order (kendaraan wajib, KM bulat >= 0, keluhan minimal 3 karakter).
 *
 * @throws ValidasiError
 */
export function validateCreateWorkOrderInput(raw: RawCreateWorkOrderInput): ValidatedCreateWorkOrderInput {
  const vehicleId = (raw.vehicleId ?? "").trim();
  if (!vehicleId) throw new ValidasiError("Pilih kendaraan terlebih dahulu.", "vehicleId");

  const odoText = String(raw.odometer ?? "").trim();
  if (!/^\d+$/.test(odoText)) {
    throw new ValidasiError("KM saat masuk harus berupa angka bulat.", "odometer");
  }
  const odometer = Number(odoText);
  if (!Number.isSafeInteger(odometer) || odometer < 0 || odometer > 2_000_000) {
    throw new ValidasiError("KM saat masuk tidak wajar (0–2.000.000).", "odometer");
  }

  const complaint = (raw.complaint ?? "").trim().replace(/\s+/g, " ");
  if (complaint.length < 3 || complaint.length > 300) {
    throw new ValidasiError("Keluhan minimal 3 karakter (maks. 300 karakter).", "complaint");
  }

  const notes = (raw.notes ?? "").trim().replace(/\s+/g, " ");
  if (notes.length > 500) {
    throw new ValidasiError("Catatan maksimal 500 karakter.", "notes");
  }

  const mechanicId = (raw.mechanicId ?? "").trim() || null;

  return { vehicleId, mechanicId, odometer, complaint, notes: notes || null };
}

/**
 * Validasi kuantitas item pekerjaan (bilangan bulat 1–99).
 *
 * @throws ValidasiError
 */
export function validateItemQuantity(raw: string | number): number {
  const text = String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) throw new ValidasiError("Qty harus berupa angka bulat.", "quantity");
  const qty = Number(text);
  if (!Number.isSafeInteger(qty) || qty < 1 || qty > 99) {
    throw new ValidasiError("Qty harus antara 1 sampai 99.", "quantity");
  }
  return qty;
}

/**
 * Pastikan stok sparepart mencukupi kebutuhan item WO (termasuk qty yang sudah ada di WO).
 *
 * @throws StokTidakCukupError
 */
export function assertSparepartStockAvailable(itemName: string, availableStock: number, requestedTotalQty: number): void {
  if (requestedTotalQty > availableStock) {
    throw new StokTidakCukupError(itemName, availableStock);
  }
}

/**
 * Validasi perpindahan status WO sekaligus alasan pembatalan bila menuju DIBATALKAN.
 *
 * @throws TransisiStatusTidakSahError | ValidasiError
 */
export function validateStatusTransition(from: WorkStatus, to: WorkStatus, note?: string | null): string | null {
  assertTransition(from, to);
  const cleanedNote = (note ?? "").trim().replace(/\s+/g, " ");
  if (to === "DIBATALKAN" && cleanedNote.length < 3) {
    throw new ValidasiError("Alasan pembatalan wajib diisi minimal 3 karakter.", "note");
  }
  if (cleanedNote.length > 300) {
    throw new ValidasiError("Catatan status maksimal 300 karakter.", "note");
  }
  return cleanedNote || null;
}

/**
 * Hitung total estimasi dari daftar subtotal item pekerjaan (bilangan bulat Rupiah).
 */
export function sumWorkOrderItems(items: { subtotal: number }[]): number {
  return items.reduce((total, item) => total + item.subtotal, 0);
}
