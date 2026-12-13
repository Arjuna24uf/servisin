import { describe, expect, it } from "vitest";
import { ValidasiError, VoucherTidakBerlakuError } from "@/domain/errors";
import {
  buildWhatsAppReceiptUrl,
  evaluateVoucher,
  normalizeDirectCartItems,
  toWhatsAppPhone,
  validatePaymentMethod,
  validateVoucherCodeInput,
} from "./validation";

const SAMPLE_VOUCHER = {
  code: "HEMAT10",
  discountType: "PERSEN" as const,
  discountValue: 10,
  maxDiscount: 200_000,
  minTransaction: 500_000,
  validFrom: new Date("2026-12-01T00:00:00Z"),
  validUntil: new Date("2027-01-31T23:59:59Z"),
  isActive: true,
};

describe("validasi modul kasir", () => {
  it("menerima kode voucher kosong atau valid sesuai Regex", () => {
    expect(validateVoucherCodeInput("")).toBeNull();
    expect(validateVoucherCodeInput("   ")).toBeNull();
    expect(validateVoucherCodeInput("hemat10")).toBe("HEMAT10");
  });

  it("menolak kode voucher tidak sesuai Regex", () => {
    expect(() => validateVoucherCodeInput("AB")).toThrow(ValidasiError);
    expect(() => validateVoucherCodeInput("HEMAT-10!")).toThrow(ValidasiError);
  });

  it("memvalidasi metode pembayaran kasir", () => {
    expect(validatePaymentMethod("TUNAI")).toBe("TUNAI");
    expect(validatePaymentMethod("QRIS")).toBe("QRIS");
    expect(() => validatePaymentMethod("KREDIT")).toThrow(ValidasiError);
  });

  it("menghitung potongan voucher dan menerapkan batas maksimal diskon", () => {
    const now = new Date("2026-12-13T12:00:00Z");
    expect(evaluateVoucher(SAMPLE_VOUCHER, 1_000_000, now)).toBe(100_000);
    expect(evaluateVoucher(SAMPLE_VOUCHER, 3_000_000, now)).toBe(200_000);
  });

  it("melempar VoucherTidakBerlakuError bila kedaluwarsa, nonaktif, atau di bawah minimum", () => {
    const now = new Date("2026-12-13T12:00:00Z");
    expect(() => evaluateVoucher(null, 1_000_000, now)).toThrow(VoucherTidakBerlakuError);
    expect(() => evaluateVoucher({ ...SAMPLE_VOUCHER, isActive: false }, 1_000_000, now)).toThrow(VoucherTidakBerlakuError);
    expect(() => evaluateVoucher(SAMPLE_VOUCHER, 400_000, now)).toThrow(VoucherTidakBerlakuError);
    expect(() => evaluateVoucher(SAMPLE_VOUCHER, 1_000_000, new Date("2027-03-01T00:00:00Z"))).toThrow(VoucherTidakBerlakuError);
  });

  it("menggabungkan item duplikat keranjang dan menolak jumlah tidak valid", () => {
    const merged = normalizeDirectCartItems([
      { sparepartId: "spr-1", quantity: 2 },
      { sparepartId: "spr-1", quantity: "3" },
      { sparepartId: "spr-2", quantity: 1 },
    ]);
    expect(merged).toEqual([
      { sparepartId: "spr-1", quantity: 5 },
      { sparepartId: "spr-2", quantity: 1 },
    ]);
    expect(() => normalizeDirectCartItems([])).toThrow(ValidasiError);
    expect(() => normalizeDirectCartItems([{ sparepartId: "spr-1", quantity: 0 }])).toThrow(ValidasiError);
  });

  it("menyusun tautan WhatsApp dengan nomor internasional dan ringkasan nota", () => {
    expect(toWhatsAppPhone("0812-3456-7890")).toBe("6281234567890");
    const url = buildWhatsAppReceiptUrl({
      workshopName: "SERVISIN Bengkel Mobil",
      invoiceNumber: "INV-20261213-001",
      workOrderCode: "WO-20261213-001",
      dateLabel: "13 Des 2026, 14.00",
      plateNumber: "B 4567 MNL",
      vehicleLabel: "Toyota Innova",
      customerPhone: "081234567890",
      items: [{ name: "Filter Oli", quantity: 1, subtotal: 85_000 }],
      subtotal: 85_000,
      discount: 0,
      voucherCode: null,
      total: 85_000,
      paymentMethodLabel: "Tunai",
      amountReceived: 100_000,
      change: 15_000,
      nextServiceNote: "± 5.000 km atau 3 bulan",
    });
    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    expect(decodeURIComponent(url)).toContain("INV-20261213-001");
    expect(decodeURIComponent(url)).toContain("Rp85.000");
  });
});
