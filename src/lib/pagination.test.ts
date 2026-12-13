import { describe, expect, it } from "vitest";
import { pageNumbers, paginate } from "./pagination";

const items = Array.from({ length: 23 }, (_, index) => index + 1);

describe("paginate", () => {
  it("memotong halaman sesuai ukuran", () => {
    const result = paginate(items, 2, 10);
    expect(result.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(result).toMatchObject({ page: 2, pageCount: 3, total: 23, from: 11, to: 20 });
  });
  it("halaman terakhir berisi sisa data", () => {
    expect(paginate(items, 3, 10)).toMatchObject({ items: [21, 22, 23], from: 21, to: 23 });
  });
  it("halaman di luar jangkauan diganti ke yang terdekat", () => {
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate(items, Number.NaN, 10).page).toBe(1);
  });
  it("daftar kosong tetap punya 1 halaman", () => {
    expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pageCount: 1, total: 0, from: 0, to: 0 });
  });
});

describe("pageNumbers", () => {
  it("menampilkan semua nomor bila sedikit", () => {
    expect(pageNumbers(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it("memakai … untuk loncatan", () => {
    expect(pageNumbers(5, 10)).toEqual([1, "…", 4, 5, 6, "…", 10]);
    expect(pageNumbers(1, 10)).toEqual([1, 2, 3, 4, "…", 10]);
    expect(pageNumbers(10, 10)).toEqual([1, "…", 7, 8, 9, 10]);
  });
});
