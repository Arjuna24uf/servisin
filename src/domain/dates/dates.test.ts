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

describe("format durasi & tanggal", () => {
  it("durasi dibulatkan ke menit", async () => {
    const { formatDuration } = await import("./index");
    expect(formatDuration(45 * 60_000 + 30_000)).toBe("45 mnt");
    expect(formatDuration(135 * 60_000)).toBe("2 jam 15 mnt");
    expect(formatDuration(120 * 60_000)).toBe("2 jam");
    expect(formatDuration(27 * 60 * 60_000)).toBe("1 hari 3 jam");
    expect(formatDuration(-5)).toBe("0 mnt");
  });

  it("nama hari & tanggal singkat Bahasa Indonesia", async () => {
    const { formatShortDate, formatShortWeekday } = await import("./index");
    expect(formatShortWeekday(new Date("2026-12-13T03:00:00Z"))).toBe("Min");
    expect(formatShortDate(new Date("2026-12-13T03:00:00Z"))).toBe("13 Des");
  });

  it("tanggal sedang untuk pill tanggal (mengikuti WIB)", async () => {
    const { formatMediumDate } = await import("./index");
    expect(formatMediumDate(new Date("2026-12-13T03:00:00Z"))).toBe("Minggu, 13 Des 2026");
    expect(formatMediumDate(new Date("2026-12-08T18:30:00Z"))).toBe("Rabu, 09 Des 2026"); // 01.30 WIB
  });

  it("tanggal dengan tahun untuk kolom tabel (mengikuti WIB)", async () => {
    const { formatDayMonthYear } = await import("./index");
    expect(formatDayMonthYear(new Date("2026-12-13T03:00:00Z"))).toBe("13 Des 2026");
    expect(formatDayMonthYear(new Date("2026-12-31T18:00:00Z"))).toBe("1 Jan 2027"); // 01.00 WIB
  });
});
