import { describe, expect, it } from "vitest";
import { StokTidakCukupError, TransisiStatusTidakSahError, ValidasiError } from "@/domain/errors";
import {
  assertSparepartStockAvailable,
  sumWorkOrderItems,
  validateCreateWorkOrderInput,
  validateItemQuantity,
  validateStatusTransition,
} from "./validation";

describe("validateCreateWorkOrderInput", () => {
  it("menerima input WO yang valid", () => {
    const result = validateCreateWorkOrderInput({
      vehicleId: "veh-1",
      mechanicId: "mec-1",
      odometer: "68500",
      complaint: "  Mesin bunyi kasar saat idle  ",
      notes: "  Cek oli sekalian ",
    });
    expect(result).toEqual({
      vehicleId: "veh-1",
      mechanicId: "mec-1",
      odometer: 68500,
      complaint: "Mesin bunyi kasar saat idle",
      notes: "Cek oli sekalian",
    });
  });

  it("menolak kendaraan kosong, odometer bukan angka, atau keluhan terlalu pendek", () => {
    expect(() => validateCreateWorkOrderInput({ vehicleId: "", odometer: 1000, complaint: "Ganti oli" })).toThrow(ValidasiError);
    expect(() => validateCreateWorkOrderInput({ vehicleId: "veh-1", odometer: "abc", complaint: "Ganti oli" })).toThrow(ValidasiError);
    expect(() => validateCreateWorkOrderInput({ vehicleId: "veh-1", odometer: 1000, complaint: "ok" })).toThrow(ValidasiError);
  });
});

describe("validateItemQuantity & assertSparepartStockAvailable", () => {
  it("memvalidasi kuantitas 1-99 dan melempar StokTidakCukupError saat stok kurang", () => {
    expect(validateItemQuantity("4")).toBe(4);
    expect(() => validateItemQuantity("0")).toThrow(ValidasiError);
    expect(() => validateItemQuantity("1.5")).toThrow(ValidasiError);

    expect(() => assertSparepartStockAvailable("Filter Oli", 5, 5)).not.toThrow();
    expect(() => assertSparepartStockAvailable("Filter Oli", 2, 4)).toThrow(StokTidakCukupError);
    expect(() => assertSparepartStockAvailable("Filter Oli", 2, 4)).toThrow("Stok Filter Oli tinggal 2");
  });
});

describe("validateStatusTransition", () => {
  it("mengizinkan transisi sah dan menolak transisi tidak sah atau batal tanpa alasan", () => {
    expect(validateStatusTransition("ANTRE", "TUNGGU_ACC", "Estimasi dikirim")).toBe("Estimasi dikirim");
    expect(validateStatusTransition("TUNGGU_ACC", "DIKERJAKAN", "Disetujui via WA")).toBe("Disetujui via WA");
    expect(validateStatusTransition("DIKERJAKAN", "SELESAI")).toBeNull();
    expect(validateStatusTransition("ANTRE", "DIBATALKAN", "Pelanggan tidak jadi servis")).toBe("Pelanggan tidak jadi servis");

    // Lompat status langsung ANTRE -> SELESAI harus ditolak
    expect(() => validateStatusTransition("ANTRE", "SELESAI")).toThrow(TransisiStatusTidakSahError);
    // SELESAI tidak bisa kembali ke DIKERJAKAN
    expect(() => validateStatusTransition("SELESAI", "DIKERJAKAN")).toThrow(TransisiStatusTidakSahError);
    // Pembatalan wajib menyertakan alasan
    expect(() => validateStatusTransition("ANTRE", "DIBATALKAN", "")).toThrow(ValidasiError);
  });
});

describe("sumWorkOrderItems", () => {
  it("menjumlahkan subtotal item secara akurat", () => {
    expect(sumWorkOrderItems([{ subtotal: 1_500_000 }, { subtotal: 500_000 }, { subtotal: 85_000 }])).toBe(2_085_000);
    expect(sumWorkOrderItems([])).toBe(0);
  });
});
