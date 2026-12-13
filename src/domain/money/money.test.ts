import { describe, expect, it } from "vitest";
import { InputBukanAngkaError, UangKurangError, toUserMessage } from "../errors";
import {
  calculateChange,
  calculateDiscount,
  calculateSubtotal,
  calculateTotal,
  formatRupiah,
  parseRupiahInput,
} from "./index";

describe("formatRupiah", () => {
  it("memakai titik ribuan tanpa desimal", () => {
    expect(formatRupiah(1876500)).toBe("Rp1.876.500");
    expect(formatRupiah(0)).toBe("Rp0");
  });
});

describe("parseRupiahInput", () => {
  it("menerima angka dengan titik, spasi, atau awalan Rp", () => {
    expect(parseRupiahInput("2.000.000")).toBe(2000000);
    expect(parseRupiahInput("Rp 50.000")).toBe(50000);
  });
  it("melempar InputBukanAngkaError untuk huruf atau kosong", () => {
    expect(() => parseRupiahInput("50rb")).toThrow(InputBukanAngkaError);
    expect(() => parseRupiahInput("")).toThrow("Isi pakai angka saja");
  });
});

describe("perhitungan nota (contoh kolase Model A)", () => {
  const items = [
    { quantity: 1, unitPrice: 1500000 }, // Turun mesin
    { quantity: 4, unitPrice: 125000 }, // Oli mesin 10W-40
    { quantity: 1, unitPrice: 85000 }, // Filter oli
  ];

  it("subtotal = Σ(qty × harga)", () => {
    expect(calculateSubtotal(items)).toBe(2085000);
  });

  it("diskon 10% voucher HEMAT10 lalu total & kembalian", () => {
    const subtotal = calculateSubtotal(items);
    const discount = calculateDiscount(subtotal, { type: "PERSEN", value: 10 });
    expect(discount).toBe(208500);
    const total = calculateTotal(subtotal, discount);
    expect(total).toBe(1876500);
    expect(calculateChange(total, 2000000)).toBe(123500);
  });
});

describe("calculateDiscount", () => {
  it("membulatkan diskon persen ke bawah", () => {
    expect(calculateDiscount(99999, { type: "PERSEN", value: 10 })).toBe(9999);
  });
  it("menghormati batas maksimal diskon", () => {
    expect(calculateDiscount(5000000, { type: "PERSEN", value: 10, maxDiscount: 100000 })).toBe(100000);
  });
  it("tidak pernah melebihi subtotal (total tidak negatif)", () => {
    const discount = calculateDiscount(40000, { type: "NOMINAL", value: 50000 });
    expect(discount).toBe(40000);
    expect(calculateTotal(40000, discount)).toBe(0);
  });
});

describe("calculateChange (try/catch)", () => {
  it("melempar UangKurangError dengan pesan sesuai PRD", () => {
    try {
      calculateChange(150000, 100000);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(UangKurangError);
      expect(toUserMessage(error)).toBe("Uang kurang Rp50.000");
    }
  });
  it("uang pas menghasilkan kembalian 0", () => {
    expect(calculateChange(150000, 150000)).toBe(0);
  });
});

describe("toUserMessage", () => {
  it("menyembunyikan detail error tak terduga", () => {
    expect(toUserMessage(new Error("connect ECONNREFUSED 10.0.0.1:5432"))).toBe(
      "Terjadi kesalahan. Coba lagi beberapa saat lagi.",
    );
  });
});
