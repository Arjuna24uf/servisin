import type { SortOrder } from "@/domain/sorting/bubbleSort";

/**
 * Parameter daftar di halaman Pelanggan & Kendaraan, dibaca dari URL
 * (`?tab=&cari=&urut=&arah=&hal=`). Semua nilai dari URL dianggap tidak
 * dipercaya: yang tidak dikenal diganti nilai bawaan.
 */

/** Tab halaman. */
export type CustomerTab = "pelanggan" | "kendaraan";

/** Kolom yang bisa diurutkan di tab Pelanggan. */
export const CUSTOMER_SORT_KEYS = ["nama", "mobil", "servis"] as const;
/** Kolom yang bisa diurutkan di tab Kendaraan. */
export const VEHICLE_SORT_KEYS = ["plat", "kendaraan", "pemilik", "km", "servis"] as const;

export type CustomerSortKey = (typeof CUSTOMER_SORT_KEYS)[number];
export type VehicleSortKey = (typeof VEHICLE_SORT_KEYS)[number];
export type ListSortKey = CustomerSortKey | VehicleSortKey;

/** Nama kolom untuk tombol urut dan pilihan urutan di HP. */
export const SORT_LABEL: Record<ListSortKey, string> = {
  nama: "Nama",
  mobil: "Jumlah mobil",
  servis: "Servis terakhir",
  plat: "Plat nomor",
  kendaraan: "Kendaraan",
  pemilik: "Pemilik",
  km: "KM terakhir",
};

/** Arah awal saat kolom baru dipilih: angka & tanggal dari yang terbesar/terbaru. */
const FIRST_ORDER: Record<ListSortKey, SortOrder> = {
  nama: "asc",
  mobil: "desc",
  servis: "desc",
  plat: "asc",
  kendaraan: "asc",
  pemilik: "asc",
  km: "desc",
};

/** Kolom urut bawaan tiap tab. */
export const DEFAULT_SORT: { pelanggan: CustomerSortKey; kendaraan: VehicleSortKey } = { pelanggan: "nama", kendaraan: "plat" };

/** Panjang maksimal kata kunci pencarian. */
export const SEARCH_MAX_LENGTH = 60;

/** Parameter daftar yang sudah bersih. */
export type ListParams = {
  tab: CustomerTab;
  query: string;
  sort: ListSortKey;
  order: SortOrder;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

/**
 * Ambil satu nilai teks dari parameter URL (abaikan nilai ganda).
 */
function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/**
 * Daftar kolom yang boleh diurutkan untuk satu tab.
 */
export function sortKeysFor(tab: CustomerTab): readonly ListSortKey[] {
  return tab === "pelanggan" ? CUSTOMER_SORT_KEYS : VEHICLE_SORT_KEYS;
}

/**
 * Baca parameter daftar dari URL dan ganti nilai yang tidak sah dengan bawaan.
 *
 * @example
 * parseListParams({ tab: "kendaraan", urut: "km" }) // { tab: "kendaraan", sort: "km", order: "desc", page: 1, query: "" }
 */
export function parseListParams(raw: RawParams): ListParams {
  const tab: CustomerTab = firstValue(raw.tab) === "kendaraan" ? "kendaraan" : "pelanggan";
  const query = firstValue(raw.cari).replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX_LENGTH);

  const requestedSort = firstValue(raw.urut);
  const sort = (sortKeysFor(tab) as readonly string[]).includes(requestedSort) ? (requestedSort as ListSortKey) : DEFAULT_SORT[tab];

  const requestedOrder = firstValue(raw.arah);
  const order: SortOrder = requestedOrder === "asc" || requestedOrder === "desc" ? requestedOrder : FIRST_ORDER[sort];

  const pageNumber = Number(firstValue(raw.hal));
  const page = /^\d{1,4}$/.test(firstValue(raw.hal)) && pageNumber >= 1 ? pageNumber : 1;

  return { tab, query, sort, order, page };
}

/**
 * Buat URL daftar dengan sebagian parameter diubah. Nilai bawaan tidak
 * ditulis supaya URL tetap pendek. Halaman kembali ke 1 bila tab, kata kunci,
 * atau urutan berubah (kecuali `page` ikut diberikan).
 */
export function listHref(current: ListParams, changes: Partial<ListParams>): string {
  const next: ListParams = { ...current, ...changes };
  if (changes.tab && changes.tab !== current.tab) {
    next.sort = DEFAULT_SORT[changes.tab];
    next.order = FIRST_ORDER[next.sort];
    next.query = changes.query ?? current.query;
  }
  const resetsPage = changes.tab !== undefined || changes.query !== undefined || changes.sort !== undefined || changes.order !== undefined;
  if (resetsPage && changes.page === undefined) next.page = 1;

  const search = new URLSearchParams();
  if (next.tab !== "pelanggan") search.set("tab", next.tab);
  if (next.query) search.set("cari", next.query);
  if (next.sort !== DEFAULT_SORT[next.tab] || next.order !== FIRST_ORDER[next.sort]) {
    search.set("urut", next.sort);
    search.set("arah", next.order);
  }
  if (next.page > 1) search.set("hal", String(next.page));
  const text = search.toString();
  return text ? `/pelanggan?${text}` : "/pelanggan";
}

/**
 * Urutan berikutnya saat judul kolom diklik: kolom yang sama → balik arah,
 * kolom lain → arah awal kolom itu.
 */
export function nextSort(current: ListParams, key: ListSortKey): { sort: ListSortKey; order: SortOrder } {
  if (current.sort === key) return { sort: key, order: current.order === "asc" ? "desc" : "asc" };
  return { sort: key, order: FIRST_ORDER[key] };
}
