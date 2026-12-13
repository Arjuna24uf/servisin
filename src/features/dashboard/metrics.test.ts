import { describe, expect, it } from "vitest";
import { progressStep, stockSeverity, summarizeWorkshop } from "./metrics";

describe("summarizeWorkshop", () => {
  it("menghitung mobil berbeda, bukan jumlah WO", () => {
    const result = summarizeWorkshop([
      { vehicleId: "mobil-a", column: "DIKERJAKAN" },
      { vehicleId: "mobil-a", column: "TUNGGU_ACC" }, // mobil yang sama, WO kedua
      { vehicleId: "mobil-b", column: "SELESAI" },
      { vehicleId: "mobil-c", column: "ANTRE" },
    ]);
    expect(result.vehiclesInWorkshop).toBe(3);
    expect(result.activeWorkOrders).toBe(3);
    expect(result.readyToPayWorkOrders).toBe(1);
    expect(result.openCounts).toEqual({ ANTRE: 1, TUNGGU_ACC: 1, DIKERJAKAN: 1, SELESAI: 1 });
  });

  it("mengabaikan WO lunas (mobil sudah pulang)", () => {
    const result = summarizeWorkshop([
      { vehicleId: "mobil-a", column: "LUNAS" },
      { vehicleId: "mobil-b", column: "ANTRE" },
    ]);
    expect(result.vehiclesInWorkshop).toBe(1);
    expect(result.activeWorkOrders).toBe(1);
  });

  it("bengkel kosong menghasilkan nol", () => {
    expect(summarizeWorkshop([])).toEqual({
      vehiclesInWorkshop: 0,
      activeWorkOrders: 0,
      readyToPayWorkOrders: 0,
      openCounts: { ANTRE: 0, TUNGGU_ACC: 0, DIKERJAKAN: 0, SELESAI: 0 },
    });
  });
});

describe("stockSeverity", () => {
  it("kritis bila habis atau <= separuh minimum", () => {
    expect(stockSeverity(0, 4)).toBe("kritis");
    expect(stockSeverity(1, 2)).toBe("kritis");
    expect(stockSeverity(3, 6)).toBe("kritis");
  });

  it("menipis bila masih di atas separuh minimum", () => {
    expect(stockSeverity(4, 6)).toBe("menipis");
    expect(stockSeverity(3, 4)).toBe("menipis");
  });
});

describe("progressStep", () => {
  it("memetakan status ke tahap 1–4", () => {
    expect(progressStep("ANTRE")).toBe(1);
    expect(progressStep("TUNGGU_ACC")).toBe(2);
    expect(progressStep("DIKERJAKAN")).toBe(3);
    expect(progressStep("SELESAI")).toBe(4);
    expect(progressStep("LUNAS")).toBe(4);
  });
});
