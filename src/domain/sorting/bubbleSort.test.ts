import { describe, expect, it } from "vitest";
import { bubbleSort, bubbleSortSteps, sortBy } from "./bubbleSort";

const identity = (n: number) => n;

describe("bubbleSort", () => {
  it("mengurutkan naik (asc) contoh PRD [38, 31, 47, 25, 62]", () => {
    const { result } = bubbleSort([38, 31, 47, 25, 62], identity, "asc");
    expect(result).toEqual([25, 31, 38, 47, 62]);
  });

  it("mengurutkan turun (desc)", () => {
    expect(sortBy([38, 31, 47, 25, 62], identity, "desc")).toEqual([62, 47, 38, 31, 25]);
  });

  it("menghitung perbandingan & penukaran dengan benar", () => {
    // Putaran 1: (38,31)T (38,47) (47,25)T (47,62)            -> 4 banding, 2 tukar
    // Putaran 2: (31,38) (38,25)T (38,47)                     -> 3 banding, 1 tukar
    // Putaran 3: (31,25)T (31,38)                             -> 2 banding, 1 tukar
    // Putaran 4: (25,31)                                       -> 1 banding, 0 tukar -> berhenti
    const stats = bubbleSort([38, 31, 47, 25, 62], identity, "asc");
    expect(stats.comparisons).toBe(10);
    expect(stats.swaps).toBe(4);
    expect(stats.passes).toBe(4);
  });

  it("berhenti dini bila data sudah urut (1 putaran, 0 tukar)", () => {
    const stats = bubbleSort([1, 2, 3, 4, 5], identity);
    expect(stats.passes).toBe(1);
    expect(stats.comparisons).toBe(4);
    expect(stats.swaps).toBe(0);
  });

  it("tidak mengubah data asli", () => {
    const data = [3, 1, 2];
    bubbleSort(data, identity);
    expect(data).toEqual([3, 1, 2]);
  });

  it("menangani data kosong dan satu elemen", () => {
    expect(sortBy([], identity)).toEqual([]);
    expect(sortBy([7], identity)).toEqual([7]);
  });

  it("stabil: elemen bernilai sama tetap pada urutan awal", () => {
    const items = [
      { name: "A", sold: 5 },
      { name: "B", sold: 9 },
      { name: "C", sold: 5 },
    ];
    expect(sortBy(items, (i) => i.sold, "asc").map((i) => i.name)).toEqual(["A", "C", "B"]);
  });

  it("mengurutkan teks A–Z tanpa membedakan huruf besar/kecil", () => {
    expect(sortBy(["budi", "Andi", "dewi", "Citra"], (s) => s)).toEqual(["Andi", "budi", "Citra", "dewi"]);
  });

  it("mengurutkan tanggal", () => {
    const dates = [new Date("2026-12-03"), new Date("2026-01-10"), new Date("2026-06-01")];
    expect(sortBy(dates, (d) => d).map((d) => d.toISOString().slice(0, 10))).toEqual([
      "2026-01-10",
      "2026-06-01",
      "2026-12-03",
    ]);
  });

  it("hasil sama dengan pengurutan bawaan pada 200 data acak", () => {
    const data = Array.from({ length: 200 }, (_, i) => (i * 7919) % 503);
    const expected = [...data].sort((a, b) => a - b); // hanya pembanding di tes
    expect(sortBy(data, identity)).toEqual(expected);
  });
});

describe("bubbleSortSteps", () => {
  it("menghasilkan satu langkah per perbandingan dengan snapshot yang benar", () => {
    const steps = [...bubbleSortSteps([3, 1, 2], identity, "asc")];
    expect(steps).toHaveLength(3);
    expect(steps[0]).toMatchObject({ left: 0, swapped: true, snapshot: [1, 3, 2], pass: 1 });
    expect(steps[1]).toMatchObject({ left: 1, swapped: true, snapshot: [1, 2, 3] });
    expect(steps[2]).toMatchObject({ left: 0, swapped: false, pass: 2, comparisons: 3, swaps: 2 });
  });
});
