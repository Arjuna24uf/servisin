import { ArrowDown, ArrowUp, ChevronsUpDown, Search, X } from "lucide-react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { SortMenu } from "./SortMenu";
import { listHref, nextSort, SEARCH_MAX_LENGTH, SORT_LABEL, type ListParams, type ListSortKey } from "../listParams";

/**
 * Tab Pelanggan / Kendaraan (gaya referensi: tab aktif oranye) dengan jumlah data.
 */
export function ListTabs({ params, counts }: { params: ListParams; counts: { customers: number; vehicles: number } }) {
  const tabs = [
    { tab: "pelanggan" as const, label: "Pelanggan", count: counts.customers },
    { tab: "kendaraan" as const, label: "Kendaraan", count: counts.vehicles },
  ];
  return (
    <nav aria-label="Jenis data" className="grid grid-cols-2 gap-2 sm:flex">
      {tabs.map(({ tab, label, count }) => {
        const active = params.tab === tab;
        return (
          <Link
            key={tab}
            href={listHref(params, { tab })}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold transition-colors sm:min-w-36",
              active ? "bg-orange-strong text-white shadow-sm" : "border border-border bg-surface text-ink hover:bg-neutral-soft",
            )}
          >
            {label}
            <span className={cx("rounded-full px-2 py-px text-xs", active ? "bg-white/20 text-white" : "bg-neutral-soft text-muted")}>{count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Kolom pencarian. Form GET biasa, jadi tetap jalan tanpa JavaScript.
 */
export function ListSearch({ params }: { params: ListParams }) {
  const placeholder = params.tab === "pelanggan" ? "Cari nama, No HP, atau plat..." : "Cari plat, merek, atau pemilik...";
  return (
    <form action="/pelanggan" role="search" className="relative w-full sm:max-w-sm">
      {params.tab !== "pelanggan" && <input type="hidden" name="tab" value={params.tab} />}
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        name="cari"
        defaultValue={params.query}
        maxLength={SEARCH_MAX_LENGTH}
        enterKeyHint="search"
        placeholder={placeholder}
        aria-label={params.tab === "pelanggan" ? "Cari pelanggan" : "Cari kendaraan"}
        className="h-11 w-full rounded-control border border-border bg-surface pr-11 pl-10 text-[15px] text-ink outline-none placeholder:text-placeholder hover:border-border-strong focus:border-teal focus:ring-3 focus:ring-teal/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {params.query && (
        <Link
          href={listHref(params, { query: "" })}
          aria-label="Hapus pencarian"
          className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-neutral-soft hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </Link>
      )}
    </form>
  );
}

/**
 * Ikon arah urut: panah naik/turun untuk kolom aktif, panah dua arah untuk lainnya.
 */
function SortIcon({ active, order }: { active: boolean; order: ListParams["order"] }) {
  if (!active) return <ChevronsUpDown className="size-3.5 text-placeholder" aria-hidden />;
  return order === "asc" ? <ArrowUp className="size-3.5 text-teal-strong" aria-hidden /> : <ArrowDown className="size-3.5 text-teal-strong" aria-hidden />;
}

/** Teks arah urut yang dibacakan pembaca layar dan muncul di keterangan. */
export function orderLabel(sort: ListSortKey, order: ListParams["order"]): string {
  const textual = sort === "nama" || sort === "plat" || sort === "kendaraan" || sort === "pemilik";
  if (textual) return order === "asc" ? "A–Z" : "Z–A";
  if (sort === "servis") return order === "asc" ? "terlama dulu" : "terbaru dulu";
  return order === "asc" ? "terkecil dulu" : "terbesar dulu";
}

type SortHeaderProps = { params: ListParams; sortKey: ListSortKey; label: string; align?: "left" | "right"; className?: string };

/**
 * Judul kolom tabel yang bisa diklik untuk mengurutkan (bubble sort di server).
 */
export function SortHeader({ params, sortKey, label, align = "left", className }: SortHeaderProps) {
  const active = params.sort === sortKey;
  const next = nextSort(params, sortKey);
  return (
    <th scope="col" aria-sort={active ? (params.order === "asc" ? "ascending" : "descending") : "none"} className={cx("py-1 font-semibold", className)}>
      <Link
        href={listHref(params, next)}
        className={cx(
          "-mx-2 inline-flex min-h-9 items-center gap-1 rounded-[6px] px-2 hover:bg-neutral-soft hover:text-ink",
          active && "text-ink",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <SortIcon active={active} order={params.order} />
        <span className="sr-only">, urutkan {orderLabel(sortKey, next.order)}</span>
      </Link>
    </th>
  );
}

/**
 * Pilihan urutan untuk HP & tablet (tabel dengan judul kolom tidak tampil di sana).
 */
export function ListSortMenu({ params, keys }: { params: ListParams; keys: readonly ListSortKey[] }) {
  const options = keys.map((key) => ({
    key,
    label: SORT_LABEL[key],
    active: params.sort === key,
    href: params.sort === key ? listHref(params, {}) : listHref(params, nextSort(params, key)),
  }));
  return (
    <SortMenu
      options={options}
      currentLabel={SORT_LABEL[params.sort]}
      order={params.order}
      orderText={orderLabel(params.sort, params.order)}
      toggleHref={listHref(params, nextSort(params, params.sort))}
    />
  );
}
