/**
 * Perhitungan uang SERVISIN (PRD 7.5).
 *
 * Semua nominal adalah bilangan bulat Rupiah — tidak ada desimal / float —
 * sehingga tidak ada selisih pembulatan.
 */

import { InputBukanAngkaError, UangKurangError, ValidasiError } from "../errors";

/** Satu baris item (jasa atau sparepart). */
export type LineItem = { quantity: number; unitPrice: number };

/** Aturan diskon. */
export type Discount =
  | { type: "NOMINAL"; value: number }
  | { type: "PERSEN"; value: number; maxDiscount?: number | null };

export { formatRupiah } from "./format";

/**
 * Ubah isian pengguna menjadi angka Rupiah.
 * Titik, spasi, dan awalan "Rp" diabaikan: "Rp1.500.000" → 1500000.
 *
 * @throws InputBukanAngkaError bila kosong atau mengandung huruf/simbol lain
 */
export function parseRupiahInput(input: string): number {
  const cleaned = input.trim().replace(/^rp/i, "").replace(/[.\s]/g, "");
  if (!/^\d+$/.test(cleaned)) {
    throw new InputBukanAngkaError();
  }
  return Number(cleaned);
}

/**
 * Pastikan nilai adalah bilangan bulat tidak negatif.
 *
 * @throws ValidasiError bila pecahan atau negatif
 */
export function assertWholeRupiah(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidasiError(`${label} harus bilangan bulat dan tidak negatif`);
  }
}

/**
 * Subtotal satu baris: jumlah × harga satuan.
 */
export function calculateLineSubtotal(item: LineItem): number {
  assertWholeRupiah(item.quantity, "Jumlah");
  assertWholeRupiah(item.unitPrice, "Harga");
  return item.quantity * item.unitPrice;
}

/**
 * Subtotal semua baris: Σ(jumlah × harga satuan).
 */
export function calculateSubtotal(items: readonly LineItem[]): number {
  let total = 0;
  for (const item of items) total += calculateLineSubtotal(item);
  return total;
}

/**
 * Hitung potongan diskon. Diskon persen dibulatkan ke bawah, dibatasi
 * `maxDiscount`, dan tidak pernah melebihi subtotal (total tidak bisa negatif).
 */
export function calculateDiscount(subtotal: number, discount: Discount | null): number {
  if (!discount) return 0;
  let amount =
    discount.type === "NOMINAL"
      ? discount.value
      : Math.floor((subtotal * discount.value) / 100);
  if (discount.type === "PERSEN" && discount.maxDiscount != null) {
    amount = Math.min(amount, discount.maxDiscount);
  }
  return Math.max(0, Math.min(amount, subtotal));
}

/**
 * Total yang harus dibayar: subtotal − diskon (minimal 0).
 */
export function calculateTotal(subtotal: number, discountAmount: number): number {
  return Math.max(0, subtotal - discountAmount);
}

/**
 * Kembalian pembayaran tunai.
 *
 * @throws UangKurangError bila uang diterima < total
 */
export function calculateChange(total: number, amountReceived: number): number {
  assertWholeRupiah(amountReceived, "Uang diterima");
  if (amountReceived < total) {
    throw new UangKurangError(total - amountReceived);
  }
  return amountReceived - total;
}
