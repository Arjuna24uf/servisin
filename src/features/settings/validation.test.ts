import { describe, expect, it } from "vitest";
import { InputBukanAngkaError, ValidasiError } from "@/domain/errors";
import { validateWorkshopSetting } from "./validation";

describe("validasi pengaturan bengkel", () => {
  it("menerima profil bengkel valid beserta target omzet", () => {
    const valid = validateWorkshopSetting({
      name: "  Bengkel Servisin Utama ",
      address: "Jl. Raya Pamulang No. 26, Tangerang",
      phone: "0812-3456-7890",
      dailyRevenueTarget: "Rp 10.000.000",
    });
    expect(valid).toEqual({
      name: "Bengkel Servisin Utama",
      address: "Jl. Raya Pamulang No. 26, Tangerang",
      phone: "081234567890",
      dailyRevenueTarget: 10_000_000,
    });
  });

  it("menolak nomor telepon tidak sesuai regex atau target bukan angka", () => {
    expect(() =>
      validateWorkshopSetting({
        name: "Bengkel Servisin",
        address: "Jl. Contoh No. 1",
        phone: "12345",
        dailyRevenueTarget: "5000000",
      }),
    ).toThrow(ValidasiError);

    expect(() =>
      validateWorkshopSetting({
        name: "Bengkel Servisin",
        address: "Jl. Contoh No. 1",
        phone: "081234567890",
        dailyRevenueTarget: "lima juta",
      }),
    ).toThrow(InputBukanAngkaError);
  });
});
