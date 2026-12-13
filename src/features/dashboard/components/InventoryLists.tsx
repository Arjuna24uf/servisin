import { ArrowDownUp, ChevronRight, TriangleAlert, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Card } from "@/components/ui/Card";
import { cx } from "@/lib/cx";
import { TOP_SPAREPART_DAYS, type DashboardData } from "@/server/queries/dashboard";
import { sparepartAssetId } from "../../inventory/sparepartImage";
import { stockSeverity } from "../metrics";

/** Jumlah baris yang tampil di Beranda (daftar lengkap ada di modul lain). */
const VISIBLE_ROWS = 3;

/** Warna lingkaran peringkat Model A: 1 emas, 2 perak, 3 perunggu/oranye. */
const RANK_CLASSES = ["bg-[#f4b740] text-navy", "bg-[#d7e0e3] text-ink", "bg-[#e89c56] text-navy"];

/**
 * Judul kartu daftar bergaya Model A: ikon tegas + judul + keterangan opsional.
 */
function ListHeader({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 [&>svg]:size-5">{icon}</span>
        <h2 className="font-heading text-[15px] font-extrabold text-ink sm:text-base">
          {title}
          {subtitle && <span className="ml-1.5 text-xs font-semibold text-muted">({subtitle})</span>}
        </h2>
      </div>
    </div>
  );
}

/**
 * Gambar kecil sparepart dalam bingkai lembut (aset disetujui, object-contain).
 */
function PartThumb({ name, category }: { name: string; category: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border/60 bg-canvas/75 p-1">
      <AssetImage id={sparepartAssetId(name, category)} alt="" displayWidth={28} />
    </span>
  );
}

/**
 * Tautan ringkas di bawah kartu daftar.
 */
function ListFooter({ href, icon, children }: { href: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className="group mt-auto flex items-center gap-1.5 border-t border-border/80 pt-2.5 text-xs font-semibold text-teal-strong hover:underline">
      {icon && <span className="[&>svg]:size-3.5">{icon}</span>}
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/**
 * Tiga sparepart paling laku (diurutkan dengan Bubble Sort di server).
 */
export function TopSparepartsList({ data }: { data: DashboardData }) {
  const rows = data.topSpareparts.slice(0, VISIBLE_ROWS);
  return (
    <Card className="flex flex-col p-4 md:px-5 md:py-4">
      <ListHeader icon={<Trophy className="text-[#d98218]" aria-hidden />} title="Sparepart Terlaris" subtitle={`${TOP_SPAREPART_DAYS} hari`} />
      {rows.length === 0 ? (
        <p className="py-5 text-center text-sm text-muted">Belum ada sparepart terjual.</p>
      ) : (
        <ol className="mb-2.5 divide-y divide-border/60">
          {rows.map((part, index) => (
            <li key={part.id} className="flex items-center gap-2.5 py-2 sm:gap-3">
              <span className={cx("grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold", RANK_CLASSES[index])}>{index + 1}</span>
              <PartThumb name={part.name} category={part.category} />
              <span className="min-w-0 flex-1 text-sm font-semibold break-words text-ink">{part.name}</span>
              <span className="tabular shrink-0 text-xs whitespace-nowrap text-muted sm:text-sm">
                <strong className="font-bold text-ink">{part.quantitySold}</strong> {part.unit}
              </span>
            </li>
          ))}
        </ol>
      )}
      <ListFooter href="/lab-bubble-sort" icon={<ArrowDownUp aria-hidden />}>
        <span title={`${data.topSparepartsSortStats.comparisons} perbandingan, ${data.topSparepartsSortStats.swaps} pertukaran`}>
          Diurutkan dengan Bubble Sort
        </span>
      </ListFooter>
    </Card>
  );
}

/**
 * Sparepart yang stoknya menipis / kritis dengan badge pill "Sisa X unit"
 * warna coral-merah khas referensi Model A.
 */
export function LowStockList({ items }: { items: DashboardData["lowStock"] }) {
  const rows = items.slice(0, VISIBLE_ROWS);
  return (
    <Card className="flex flex-col p-4 md:px-5 md:py-4">
      <ListHeader icon={<TriangleAlert className="text-[#e09319]" aria-hidden />} title="Stok Menipis" subtitle={items.length > 0 ? `${items.length} barang` : undefined} />
      {rows.length === 0 ? (
        <p className="py-5 text-center text-sm text-muted">Semua stok aman.</p>
      ) : (
        <ul className="mb-2.5 divide-y divide-border/60">
          {rows.map((item) => {
            const critical = stockSeverity(item.stock, item.minStock) === "kritis";
            return (
              <li key={item.id} className="flex items-center gap-2.5 py-2 sm:gap-3">
                <PartThumb name={item.name} category={item.category} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words text-ink">{item.name}</span>
                  <span className="tabular block text-[11px] text-muted">
                    Min. {item.minStock} {item.unit}
                  </span>
                </span>
                <span
                  className={cx(
                    "tabular inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
                    critical ? "bg-[#fde8e8] text-[#b92e2e]" : "bg-[#fef0e2] text-[#b34d08]",
                  )}
                >
                  Sisa {item.stock} {item.unit}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <ListFooter href="/gudang">{items.length > VISIBLE_ROWS ? `Lihat semua ${items.length} barang di Gudang` : "Buka Gudang"}</ListFooter>
    </Card>
  );
}
