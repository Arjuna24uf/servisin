/**
 * Pembuat kode dokumen: WO-20261213-001, INV-20261213-001.
 * Formatnya cocok dengan PATTERNS di src/domain/validation.
 */

import { toWibDateKey } from "../dates";

/** Awalan kode dokumen yang dipakai aplikasi. */
export type DocumentPrefix = "WO" | "INV";

/**
 * Susun kode dokumen dari awalan, tanggal (WIB), dan nomor urut harian.
 *
 * @throws RangeError bila nomor urut di luar 1–999.
 */
export function formatDocumentCode(prefix: DocumentPrefix, date: Date, sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 999) {
    throw new RangeError("Nomor urut harian harus 1–999");
  }
  return `${prefix}-${toWibDateKey(date)}-${String(sequence).padStart(3, "0")}`;
}

/**
 * Susun kode master data, mis. SPR-001 atau JSA-012.
 */
export function formatMasterCode(prefix: "SPR" | "JSA", sequence: number): string {
  return `${prefix}-${String(sequence).padStart(3, "0")}`;
}
