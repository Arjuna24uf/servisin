import { describe, expect, it } from "vitest";
import { ValidasiError } from "../errors";
import { assertValidField, formatPhoneNumber, formatPlateNumber, toPlateKey, validateField, type FieldName } from "./index";

/** [isian, contoh benar, contoh salah] */
const CASES: [FieldName, string[], string[]][] = [
  ["plateNumber", ["B 1234 KJT", "b1234kjt", "AB 1 X", "D 88 RSA"], ["1234B", "B1234", "B 12345 ABC", "ABC 12 D"]],
  ["phone", ["081234567890", "6281234567890", "0812-3456-7890", "+6281234567"], ["12345", "0812abc", "62123456789", "0712345678"]],
  ["email", ["budi@mail.com", "Rina.Dewi@bengkel.co.id"], ["budi@", "budi.com", "budi @mail.com"]],
  ["password", ["Bengkel123", "Admin12345"], ["12345678", "bengkel123", "BENGKEL123", "Bk1"]],
  ["vin", ["MHKM1BA3JKJ012345", "1HGCM82633A004352"], ["MHKM1BA3JKJ01234", "MHKM1BA3JKJ01234O", "IHGCM82633A004352"]],
  ["sparepartCode", ["SPR-001", "spr-014"], ["SPR14", "SPR-0001", "SP-001"]],
  ["serviceCode", ["JSA-003"], ["JASA3", "JSA-03"]],
  ["workOrderCode", ["WO-20261213-001"], ["WO-2026121-001", "WO20261213001"]],
  ["voucherCode", ["HEMAT10", "abcd"], ["hemat 10!", "ABC", "ABCDEFGHIJKLM"]],
  ["isoDate", ["2026-12-13", "2026-01-31"], ["2026-13-01", "13-12-2026", "2026-12-32"]],
  ["personName", ["Budi Santoso", "Dewi O'Neil", "Rizki P."], ["B4di#", "1Andi", "A"]],
];

describe("validateField", () => {
  for (const [field, valid, invalid] of CASES) {
    it(`${field}: menerima contoh benar`, () => {
      for (const value of valid) expect(validateField(field, value).valid, value).toBe(true);
    });
    it(`${field}: menolak contoh salah dengan pesan`, () => {
      for (const value of invalid) {
        const result = validateField(field, value);
        expect(result.valid, value).toBe(false);
        if (!result.valid) expect(result.message.length).toBeGreaterThan(5);
      }
    });
  }

  it("merapikan input (kapital & spasi berlebih)", () => {
    expect(validateField("plateNumber", "  b   1234   kjt ")).toEqual({ valid: true, value: "B 1234 KJT" });
    expect(validateField("phone", "0812 3456 7890")).toEqual({ valid: true, value: "081234567890" });
  });

  it("password tidak diubah sama sekali (spasi tetap)", () => {
    expect(validateField("password", " Bengkel123 ")).toEqual({ valid: true, value: " Bengkel123 " });
    expect(validateField("password", "Beng  kel1")).toEqual({ valid: true, value: "Beng  kel1" });
  });
});

describe("assertValidField", () => {
  it("melempar ValidasiError lengkap dengan nama kolom", () => {
    try {
      assertValidField("plateNumber", "12345");
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidasiError);
      expect((error as ValidasiError).field).toBe("plateNumber");
      expect((error as ValidasiError).message).toBe("Format plat salah. Contoh: B 1234 ABC");
    }
  });
});

describe("plat nomor", () => {
  it("memformat plat untuk tampilan", () => {
    expect(formatPlateNumber("b1234kjt")).toBe("B 1234 KJT");
    expect(formatPlateNumber("12345")).toBeNull();
  });
  it("membuat kunci pencarian tanpa spasi", () => {
    expect(toPlateKey("B 1234 KJT")).toBe("B1234KJT");
  });
});

describe("no HP", () => {
  it("dikelompokkan 4 digit untuk tampilan", () => {
    expect(formatPhoneNumber("081234567890")).toBe("0812-3456-7890");
    expect(formatPhoneNumber("08123456789")).toBe("0812-3456-789");
  });
  it("nilai bukan angka dibiarkan apa adanya", () => {
    expect(formatPhoneNumber("-")).toBe("-");
  });
});
