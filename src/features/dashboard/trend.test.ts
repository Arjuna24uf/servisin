import { describe, expect, it } from "vitest";
import { parseWibDate, toIsoDateWib } from "@/domain/dates";
import { compareWithPrevious, targetProgress } from "./trend";

describe("compareWithPrevious", () => {
  it("menghitung persen naik/turun", () => {
    expect(compareWithPrevious(1_126_000, 1_000_000)).toEqual({ direction: "up", label: "+12,6% dari kemarin" });
    expect(compareWithPrevious(500_000, 1_000_000)).toEqual({ direction: "down", label: "−50% dari kemarin" });
  });
  it("tidak membagi dengan nol", () => {
    expect(compareWithPrevious(0, 0).direction).toBe("flat");
    expect(compareWithPrevious(250_000, 0).label).toBe("Kemarin belum ada data");
  });
});

describe("targetProgress", () => {
  it("dibatasi 0–100", () => {
    expect(targetProgress(2_500_000, 5_000_000)).toBe(50);
    expect(targetProgress(9_000_000, 5_000_000)).toBe(100);
    expect(targetProgress(100, 0)).toBe(0);
  });
});

describe("parseWibDate", () => {
  it("menerima tanggal asli dan bolak-balik konsisten", () => {
    const date = parseWibDate("2026-12-13");
    expect(date && toIsoDateWib(date)).toBe("2026-12-13");
  });
  it("menolak tanggal yang tidak ada", () => {
    expect(parseWibDate("2026-02-31")).toBeNull();
    expect(parseWibDate("13-12-2026")).toBeNull();
  });
});
