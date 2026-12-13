import { describe, expect, it } from "vitest";
import { formatDocumentCode, formatMasterCode } from "../codes";
import { validateField } from "../validation";
import { formatLongDate, startOfWibDay, toWibDateKey, wibDayRange } from "./index";

describe("tanggal WIB", () => {
  it("awal hari dihitung dalam WIB, bukan UTC", () => {
    // 13 Des 20.00 UTC = 14 Des 03.00 WIB -> awal hari = 14 Des 00.00 WIB = 13 Des 17.00 UTC
    expect(startOfWibDay(new Date("2026-12-13T20:00:00Z")).toISOString()).toBe("2026-12-13T17:00:00.000Z");
    // 13 Des 10.00 UTC = 13 Des 17.00 WIB -> 13 Des 00.00 WIB = 12 Des 17.00 UTC
    expect(startOfWibDay(new Date("2026-12-13T10:00:00Z")).toISOString()).toBe("2026-12-12T17:00:00.000Z");
  });

  it("rentang satu hari panjangnya 24 jam", () => {
    const { start, end } = wibDayRange(new Date("2026-12-13T10:00:00Z"));
    expect(end.getTime() - start.getTime()).toBe(86_400_000);
  });

  it("kunci tanggal mengikuti WIB", () => {
    expect(toWibDateKey(new Date("2026-12-13T18:30:00Z"))).toBe("20261214");
  });

  it("format tanggal panjang Bahasa Indonesia", () => {
    expect(formatLongDate(new Date("2026-12-13T03:00:00Z"))).toBe("Minggu, 13 Desember 2026");
  });
});

describe("kode dokumen", () => {
  it("menghasilkan kode yang lolos regex", () => {
    const code = formatDocumentCode("WO", new Date("2026-12-13T03:00:00Z"), 7);
    expect(code).toBe("WO-20261213-007");
    expect(validateField("workOrderCode", code).valid).toBe(true);
    expect(validateField("sparepartCode", formatMasterCode("SPR", 14)).valid).toBe(true);
  });

  it("menolak nomor urut di luar 1–999", () => {
    expect(() => formatDocumentCode("INV", new Date(), 0)).toThrow(RangeError);
    expect(() => formatDocumentCode("INV", new Date(), 1000)).toThrow(RangeError);
  });
});
