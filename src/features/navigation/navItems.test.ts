import { describe, expect, it } from "vitest";
import { isNavActive, navItemsForRole, splitMobileNav } from "./navItems";

describe("navigasi bawah HP", () => {
  it("admin: 4 menu utama, Lainnya berisi Gudang, Laporan, Lab, Pengaturan", () => {
    const { primary, more } = splitMobileNav(navItemsForRole("ADMIN"));
    expect(primary.map((item) => item.href)).toEqual(["/beranda", "/pelanggan", "/work-order", "/kasir"]);
    expect(more.map((item) => item.href)).toEqual(["/gudang", "/laporan", "/lab-bubble-sort", "/pengaturan"]);
  });

  it("kasir: Lainnya tidak berisi Laporan & Pengaturan", () => {
    const { primary, more } = splitMobileNav(navItemsForRole("KASIR"));
    expect(primary).toHaveLength(4);
    expect(more.map((item) => item.href)).toEqual(["/gudang", "/lab-bubble-sort"]);
  });
});

describe("isNavActive", () => {
  it("aktif untuk halaman itu dan sub-halamannya saja", () => {
    expect(isNavActive("/work-order", "/work-order")).toBe(true);
    expect(isNavActive("/work-order", "/work-order/WO-1")).toBe(true);
    expect(isNavActive("/kasir", "/kasir-lain")).toBe(false);
  });
});
