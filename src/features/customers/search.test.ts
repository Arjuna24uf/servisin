import { describe, expect, it } from "vitest";
import { toSearchTerms } from "./search";

describe("toSearchTerms", () => {
  it("plat dengan spasi menjadi kunci plat", () => {
    expect(toSearchTerms("b 1234").plateKey).toBe("B1234");
  });
  it("No HP dengan strip/spasi dan awalan 0 atau 62 dicari dua-duanya", () => {
    expect(toSearchTerms("0812-3456").phones).toEqual(["08123456", "628123456"]);
    expect(toSearchTerms("+62 812 3456").phones).toEqual(["628123456", "08123456"]);
  });
  it("teks biasa tidak dianggap No HP", () => {
    expect(toSearchTerms("Budi").phones).toEqual([]);
    expect(toSearchTerms("12").phones).toEqual([]);
  });
});
