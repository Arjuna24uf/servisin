import { describe, expect, it } from "vitest";
import { formatOdometer } from "./format";

describe("formatOdometer", () => {
  it("memakai titik ribuan dan satuan km", () => {
    expect(formatOdometer(102340)).toBe("102.340 km");
    expect(formatOdometer(0)).toBe("0 km");
  });
});
