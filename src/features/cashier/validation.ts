/**
 * Validasi & utilitas bisnis modul Kasir / Transaksi (Phase 5).
 * Memakai Regex terpusat, custom error, dan aritmetika Rupiah bulat dari src/domain.
 */

import {
  ValidasiError,
  VoucherTidakBerlakuError,
} from "@/domain/errors";
import { calculateDiscount, formatRupiah } from "@/domain/money";
import { assertValidField } from "@/domain/validation";

export type CashierPaymentMethod = "TUNAI" | "TRANSFER" | "QRIS";

export type VoucherRule = {
  code: string;
  discountType: "NOMINAL" | "PERSEN";
  discountValue: number;
  maxDiscount: number | null;
  minTransaction: number;
  validFrom: Date;
  validUntil: Date;
  isActive: boolean;
};

export type DirectCartItemInput = {
  sparepartId: string;
  quantity: number | string;
};

/**
 * Validasi input kode voucher (opsional).
 * Bila kosong -> mengembalikan null; bila diisi -> wajib lolos Regex `voucherCode`.
 *
 * @throws ValidasiError bila format kode voucher tidak sesuai regex
 */
export function validateVoucherCodeInput(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  return assertValidField("voucherCode", trimmed);
}

/**
 * Validasi metode pembayaran kasir.
 *
 * @throws ValidasiError bila metode tidak dikenali
 */
export function validatePaymentMethod(raw: string): CashierPaymentMethod {
  if (raw === "TUNAI" || raw === "TRANSFER" || raw === "QRIS") {
    return raw;
  }
  throw new ValidasiError("Pilih metode pembayaran yang valid (Tunai, Transfer, atau QRIS).", "paymentMethod");
}

/**
 * Evaluasi kelayakan voucher dan hitung potongan Rupiah.
 *
 * @throws VoucherTidakBerlakuError bila voucher tidak aktif, di luar masa berlaku, atau subtotal belum memenuhi syarat minimum
 */
export function evaluateVoucher(
  voucher: VoucherRule | null | undefined,
  subtotal: number,
  now: Date = new Date(),
): number {
  if (!voucher || !voucher.isActive) {
    throw new VoucherTidakBerlakuError();
  }
  if (now.getTime() < voucher.validFrom.getTime() || now.getTime() > voucher.validUntil.getTime()) {
    throw new VoucherTidakBerlakuError();
  }
  if (subtotal < voucher.minTransaction) {
    throw new VoucherTidakBerlakuError();
  }
  return calculateDiscount(subtotal, {
    type: voucher.discountType,
    value: voucher.discountValue,
    maxDiscount: voucher.maxDiscount,
  });
}

/**
 * Validasi daftar item keranjang penjualan langsung (gabungkan duplikat sparepartId).
 *
 * @throws ValidasiError bila keranjang kosong atau jumlah tidak sah
 */
export function normalizeDirectCartItems(
  items: readonly DirectCartItemInput[],
): Array<{ sparepartId: string; quantity: number }> {
  if (!items || items.length === 0) {
    throw new ValidasiError("Tambahkan minimal 1 sparepart ke keranjang.", "items");
  }

  const merged = new Map<string, number>();
  for (const item of items) {
    const sparepartId = item.sparepartId.trim();
    if (!sparepartId) {
      throw new ValidasiError("Sparepart tidak valid.", "items");
    }
    const rawQty = String(item.quantity).trim();
    if (!/^\d+$/.test(rawQty)) {
      throw new ValidasiError("Jumlah barang harus bilangan bulat positif.", "items");
    }
    const qty = Number(rawQty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
      throw new ValidasiError("Jumlah barang harus antara 1 sampai 999.", "items");
    }
    merged.set(sparepartId, (merged.get(sparepartId) ?? 0) + qty);
  }

  return Array.from(merged.entries()).map(([sparepartId, quantity]) => ({
    sparepartId,
    quantity,
  }));
}

/**
 * Normalisasi nomor HP ke format internasional WhatsApp (628...).
 * Mengembalikan null bila nomor kosong atau tidak valid.
 */
export function toWhatsAppPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  if (digits.startsWith("08")) return `62${digits.slice(1)}`;
  if (digits.startsWith("628")) return digits;
  return null;
}

export type WhatsAppReceiptPayload = {
  workshopName: string;
  invoiceNumber: string;
  workOrderCode: string | null;
  dateLabel: string;
  plateNumber: string | null;
  vehicleLabel: string | null;
  customerPhone: string | null;
  items: ReadonlyArray<{ name: string; quantity: number; subtotal: number }>;
  subtotal: number;
  discount: number;
  voucherCode: string | null;
  total: number;
  paymentMethodLabel: string;
  amountReceived: number;
  change: number;
  nextServiceNote: string | null;
};

/**
 * Susun tautan WhatsApp berisi ringkasan nota transaksi yang rapi untuk pelanggan.
 */
export function buildWhatsAppReceiptUrl(payload: WhatsAppReceiptPayload): string {
  const lines: string[] = [
    `*${payload.workshopName}*`,
    payload.workOrderCode ? `NOTA SERVIS — ${payload.invoiceNumber}` : `NOTA PENJUALAN — ${payload.invoiceNumber}`,
    `Tanggal: ${payload.dateLabel}`,
  ];
  if (payload.workOrderCode) lines.push(`No. WO: ${payload.workOrderCode}`);
  if (payload.plateNumber) {
    lines.push(`Kendaraan: ${payload.plateNumber}${payload.vehicleLabel ? ` (${payload.vehicleLabel})` : ""}`);
  }
  lines.push("--------------------------------");
  for (const item of payload.items) {
    lines.push(`• ${item.name} x${item.quantity} = ${formatRupiah(item.subtotal)}`);
  }
  lines.push("--------------------------------");
  lines.push(`Subtotal: ${formatRupiah(payload.subtotal)}`);
  if (payload.discount > 0) {
    lines.push(`Diskon${payload.voucherCode ? ` (${payload.voucherCode})` : ""}: -${formatRupiah(payload.discount)}`);
  }
  lines.push(`*Total: ${formatRupiah(payload.total)}*`);
  lines.push(`Bayar (${payload.paymentMethodLabel}): ${formatRupiah(payload.amountReceived)}`);
  if (payload.change > 0) {
    lines.push(`Kembalian: ${formatRupiah(payload.change)}`);
  }
  if (payload.nextServiceNote) {
    lines.push("");
    lines.push(`Pengingat servis berikutnya: ${payload.nextServiceNote}`);
  }
  lines.push("");
  lines.push("Terima kasih telah mempercayakan kendaraan Anda kepada kami!");

  const text = encodeURIComponent(lines.join("\n"));
  const waPhone = toWhatsAppPhone(payload.customerPhone);
  return waPhone ? `https://wa.me/${waPhone}?text=${text}` : `https://wa.me/?text=${text}`;
}
