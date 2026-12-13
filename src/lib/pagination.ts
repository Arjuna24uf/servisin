/** Jumlah baris per halaman tabel. */
export const PAGE_SIZE = 10;

/** Satu halaman data beserta keterangannya. */
export type PageResult<T> = {
  items: T[];
  /** Halaman yang ditampilkan (sudah dibatasi 1..pageCount). */
  page: number;
  pageCount: number;
  total: number;
  /** Nomor baris pertama & terakhir yang tampil (1-based, 0 bila kosong). */
  from: number;
  to: number;
};

/**
 * Potong daftar (yang sudah diurutkan) menjadi satu halaman.
 * Halaman di luar jangkauan diganti ke halaman terdekat yang ada.
 *
 * @example
 * paginate(items, 2, 10) // baris 11–20
 */
export function paginate<T>(items: readonly T[], page: number, pageSize: number = PAGE_SIZE): PageResult<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (safePage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page: safePage,
    pageCount,
    total,
    from: total === 0 ? 0 : start + 1,
    to: start + pageItems.length,
  };
}

/**
 * Nomor halaman yang ditampilkan di navigasi, dengan "…" untuk loncatan.
 * Selalu memuat halaman pertama, terakhir, dan tetangga halaman aktif.
 *
 * @example
 * pageNumbers(5, 10) // [1, "…", 4, 5, 6, "…", 10]
 */
export function pageNumbers(current: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const wanted = new Set([1, pageCount, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => wanted.add(page));
  if (current >= pageCount - 2) [pageCount - 3, pageCount - 2, pageCount - 1].forEach((page) => wanted.add(page));

  const result: (number | "…")[] = [];
  let previous = 0;
  for (let page = 1; page <= pageCount; page += 1) {
    if (!wanted.has(page)) continue;
    if (page - previous > 1) result.push("…");
    result.push(page);
    previous = page;
  }
  return result;
}
