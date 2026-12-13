import { describe, expect, it } from "vitest";
import { StokTidakCukupError, ValidasiError } from "@/domain/errors";
import { validateServiceInput, validateSparepartInput, validateStockAdjustment } from "./validation";

describe("validateSparepartInput", () => {
  it("menerima sparepart valid dengan kode SPR-001", () => {
    const result = validateSparepartInput({
      code: "spr-015",
      name: "  Oli Mesin 5W-30  ",
      category: "Oli",
      unit: "liter",
      stock: "12",
      minStock: "5",
      purchasePrice: "110000",
      sellingPrice: "165000",
    });
    expect(result).toEqual({
      code: "SPR-015",
      name: "Oli Mesin 5W-30",
      category: "Oli",
      unit: "liter",
      stock: 12,
      minStock: 5,
      purchasePrice: 110000,
      sellingPrice: 165000,
    });
  });

  it("menolak kode bukan SPR-NNN, stok negatif, atau harga bukan angka", () => {
    expect(() =>
      validateSparepartInput({
        code: "PART-01",
        name: "Filter",
        category: "Filter",
        unit: "pcs",
        stock: 5,
        minStock: 2,
        purchasePrice: 50000,
        sellingPrice: 80000,
      }),
    ).toThrow(ValidasiError);

    expect(() =>
      validateSparepartInput({
        code: "SPR-099",
        name: "Filter",
        category: "Filter",
        unit: "pcs",
        stock: -1,
        minStock: 2,
        purchasePrice: 50000,
        sellingPrice: 80000,
      }),
    ).toThrow(ValidasiError);
  });
});

describe("validateServiceInput", () => {
  it("menerima jasa valid dengan kode JSA-001 dan menolak kode salah", () => {
    const result = validateServiceInput({
      code: "jsa-010",
      name: "Spooring & Balancing",
      price: "250000",
      estimatedMinutes: "90",
    });
    expect(result.code).toBe("JSA-010");
    expect(result.price).toBe(250000);

    expect(() =>
      validateServiceInput({ code: "SRV-010", name: "Tune Up", price: 150000, estimatedMinutes: 60 }),
    ).toThrow(ValidasiError);
  });
});

describe("validateStockAdjustment", () => {
  it("menghitung stok masuk & penyesuaian positif/negatif yang aman", () => {
    expect(validateStockAdjustment("Filter Oli", 4, "MASUK", "10")).toEqual({
      delta: 10,
      stockAfter: 14,
      note: "Penambahan stok gudang",
    });
    expect(validateStockAdjustment("Filter Oli", 4, "PENYESUAIAN", "-2", "Koreksi opname fisik")).toEqual({
      delta: -2,
      stockAfter: 2,
      note: "Koreksi opname fisik",
    });
  });

  it("menolak perubahan stok yang membuat stok negatif (StokTidakCukupError)", () => {
    expect(() => validateStockAdjustment("Aki Kering 45Ah", 1, "PENYESUAIAN", "-5", "Opname")).toThrow(StokTidakCukupError);
    expect(() => validateStockAdjustment("Aki Kering 45Ah", 1, "PENYESUAIAN", "-5", "Opname")).toThrow("Stok Aki Kering 45Ah tinggal 1");
    expect(() => validateStockAdjustment("Aki Kering 45Ah", 1, "MASUK", "-2")).toThrow(ValidasiError);
  });
});
