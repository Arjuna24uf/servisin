import { describe, expect, it } from "vitest";
import { listHref, nextSort, parseListParams, SEARCH_MAX_LENGTH } from "./listParams";

describe("parseListParams", () => {
  it("memakai nilai bawaan bila URL kosong", () => {
    expect(parseListParams({})).toEqual({ tab: "pelanggan", query: "", sort: "nama", order: "asc", page: 1 });
  });
  it("membaca parameter yang sah", () => {
    expect(parseListParams({ tab: "kendaraan", cari: "  b  1234 ", urut: "km", arah: "asc", hal: "2" })).toEqual({
      tab: "kendaraan",
      query: "b 1234",
      sort: "km",
      order: "asc",
      page: 2,
    });
  });
  it("kolom urut yang bukan milik tab diganti bawaan", () => {
    expect(parseListParams({ tab: "pelanggan", urut: "plat" }).sort).toBe("nama");
    expect(parseListParams({ tab: "kendaraan", urut: "hapus" }).sort).toBe("plat");
  });
  it("arah bawaan mengikuti jenis kolom", () => {
    expect(parseListParams({ urut: "servis" }).order).toBe("desc");
    expect(parseListParams({ urut: "nama", arah: "acak" }).order).toBe("asc");
  });
  it("halaman tidak sah menjadi 1 dan kata kunci dibatasi panjangnya", () => {
    expect(parseListParams({ hal: "-3" }).page).toBe(1);
    expect(parseListParams({ hal: "2abc" }).page).toBe(1);
    expect(parseListParams({ cari: "x".repeat(200) }).query).toHaveLength(SEARCH_MAX_LENGTH);
  });
  it("nilai ganda di URL memakai yang pertama", () => {
    expect(parseListParams({ tab: ["kendaraan", "pelanggan"] }).tab).toBe("kendaraan");
  });
});

describe("listHref", () => {
  const base = parseListParams({});
  it("tidak menulis nilai bawaan", () => {
    expect(listHref(base, {})).toBe("/pelanggan");
  });
  it("ganti halaman dan urutan", () => {
    expect(listHref(base, { page: 3 })).toBe("/pelanggan?hal=3");
    expect(listHref({ ...base, page: 3 }, { sort: "mobil", order: "desc" })).toBe("/pelanggan?urut=mobil&arah=desc");
  });
  it("pindah tab memakai urutan bawaan tab itu dan tetap membawa kata kunci", () => {
    expect(listHref({ ...base, query: "budi", sort: "mobil", order: "desc", page: 2 }, { tab: "kendaraan" })).toBe("/pelanggan?tab=kendaraan&cari=budi");
  });
});

describe("nextSort", () => {
  const base = parseListParams({});
  it("kolom yang sama membalik arah", () => {
    expect(nextSort(base, "nama")).toEqual({ sort: "nama", order: "desc" });
  });
  it("kolom baru memakai arah awalnya", () => {
    expect(nextSort(base, "servis")).toEqual({ sort: "servis", order: "desc" });
  });
});
