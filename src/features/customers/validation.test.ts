import { describe, expect, it } from "vitest";
import { ValidasiError } from "@/domain/errors";
import { computeNextServiceEstimate, validateCustomerInput, validateVehicleInput } from "./validation";

describe("validateCustomerInput", () => {
  it("menerima input pelanggan valid dan menormalkan spasi/HP/email", () => {
    const result = validateCustomerInput({
      name: "  Budi   Santoso ",
      phone: "0812-3456-7890",
      email: "  BUDI@Email.COM ",
      address: "  Jl. Raya Pamulang No. 26  ",
    });
    expect(result).toEqual({
      name: "Budi Santoso",
      phone: "081234567890",
      email: "budi@email.com",
      address: "Jl. Raya Pamulang No. 26",
    });
  });

  it("mengizinkan email dan alamat kosong", () => {
    const result = validateCustomerInput({ name: "Siti Rahmawati", phone: "081234567805" });
    expect(result.email).toBeNull();
    expect(result.address).toBeNull();
  });

  it("menolak nama berisi angka, HP salah, dan email salah", () => {
    expect(() => validateCustomerInput({ name: "Budi123", phone: "081234567890" })).toThrow(ValidasiError);
    expect(() => validateCustomerInput({ name: "Budi Santoso", phone: "0215551234" })).toThrow(ValidasiError);
    expect(() => validateCustomerInput({ name: "Budi Santoso", phone: "081234567890", email: "bukan-email" })).toThrow(ValidasiError);
  });
});

describe("validateVehicleInput", () => {
  it("memformat plat dan kunci plat serta menerima VIN 17 karakter valid", () => {
    const result = validateVehicleInput(
      {
        plateNumber: "b1234kjt",
        brand: "Toyota",
        model: "Avanza",
        year: "2020",
        color: "Putih",
        vin: "mhkm1ba3jkj012345",
        lastOdometer: "92340",
      },
      2026,
    );
    expect(result).toEqual({
      plateNumber: "B 1234 KJT",
      plateKey: "B1234KJT",
      brand: "Toyota",
      model: "Avanza",
      year: 2020,
      color: "Putih",
      vin: "MHKM1BA3JKJ012345",
      lastOdometer: 92340,
    });
  });

  it("menolak plat salah format, VIN berisi I/O/Q, tahun tidak wajar, dan KM negatif", () => {
    expect(() =>
      validateVehicleInput({ plateNumber: "1234 ABC", brand: "Honda", model: "Brio", year: 2022, lastOdometer: 1000 }, 2026),
    ).toThrow(ValidasiError);
    expect(() =>
      validateVehicleInput(
        { plateNumber: "B 1234 ABC", brand: "Honda", model: "Brio", year: 2022, vin: "MHKM1BA3JKJ01234O", lastOdometer: 1000 },
        2026,
      ),
    ).toThrow(ValidasiError);
    expect(() =>
      validateVehicleInput({ plateNumber: "B 1234 ABC", brand: "Honda", model: "Brio", year: 1899, lastOdometer: 1000 }, 2026),
    ).toThrow(ValidasiError);
    expect(() =>
      validateVehicleInput({ plateNumber: "B 1234 ABC", brand: "Honda", model: "Brio", year: 2022, lastOdometer: -50 }, 2026),
    ).toThrow(ValidasiError);
  });
});

describe("computeNextServiceEstimate", () => {
  it("menambahkan 10.000 km dan 3 bulan dari tanggal servis terakhir", () => {
    const base = new Date("2026-12-09T05:00:00Z");
    const estimate = computeNextServiceEstimate(92_340, base);
    expect(estimate.nextOdometer).toBe(102_340);
    expect(estimate.nextDate?.getUTCFullYear()).toBe(2027);
    expect(estimate.nextDate?.getUTCMonth()).toBe(2); // Maret (0-indexed)
  });
});
