import { ArrowDownUp, ChevronRight, OctagonAlert, TriangleAlert, Trophy } from "lucide-react";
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

/** Warna lingkaran peringkat: 1 kuning, 2 abu-abu, 3 oranye (sesuai referensi). */
const RANK_CLASSES = ["bg-warning text-navy", "bg-neutral-soft text-ink", "bg-orange-soft text-orange-strong"];

/**
 * Judul kartu daftar: ikon berwarna + judul + keterangan kecil.
 */
function ListHeader({ icon, title, note }: { icon: ReactNode; title: string; note?: string }) {
  return (
    <div className="mb-2 flex items-center gap-2.5">
      <span className="[&>svg]:size-5">{icon}</span>
      <h2 className="font-heading text-base font-bold text-ink">
        {title} {note && <span className="text-xs font-semibold text-muted">({note})</span>}
      </h2>
    </div>
  );
}

/**
 * Gambar kecil sparepart (aset disetujui, object-contain).
 */
function PartThumb({ name, category }: { name: string; category: string }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center">
      <AssetImage id={sparepartAssetId(name, category)} alt="" displayWidth={34} />
    </span>
  );
}

/**
 * Tautan kecil di bawah kartu daftar.
 */
function ListFooter({ href, icon, children }: { href: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className="group mt-auto flex items-center gap-2 border-t border-border pt-3 text-xs font-semibold text-teal-strong hover:underline">
      {icon && <span className="[&>svg]:size-3.5">{icon}</span>}
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/**
 * Tiga sparepart paling laku. Urutannya hasil bubble sort di server.
 */
export function TopSparepartsList({ data }: { data: DashboardData }) {
  const rows = data.topSpareparts.slice(0, VISIBLE_ROWS);
  return (
    <Card className="flex flex-col">
      <ListHeader icon={<Trophy className="text-orange-strong" aria-hidden />} title="Sparepart Terlaris" note={`${TOP_SPAREPART_DAYS} hari`} />
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Belum ada sparepart terjual.</p>
      ) : (
        <ol className="mb-3 divide-y divide-border/70">
          {rows.map((part, index) => (
            <li key={part.id} className="flex items-center gap-3 py-2.5">
              <span className={cx("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", RANK_CLASSES[index])}>{index + 1}</span>
              <PartThumb name={part.name} category={part.category} />
              <span className="min-w-0 flex-1 text-sm font-medium break-words text-ink">{part.name}</span>
              <span className="tabular shrink-0 text-sm text-muted">
                <span className="font-semibold text-ink">{part.quantitySold}</span> {part.unit}
              </span>
            </li>
          ))}
        </ol>
      )}
      <ListFooter href="/lab-bubble-sort" icon={<ArrowDownUp aria-hidden />}>
        <span title={`${data.topSparepartsSortStats.comparisons} perbandingan, ${data.topSparepartsSortStats.swaps} pertukaran`}>Diurutkan dengan Bubble Sort</span>
      </ListFooter>
    </Card>
  );
}

/**
 * Sparepart yang stoknya sudah di bawah/sama dengan minimum, paling kritis
 * di atas. Tingkat bahaya berupa ikon + teks, bukan warna saja.
 */
export function LowStockList({ items }: { items: DashboardData["lowStock"] }) {
  const rows = items.slice(0, VISIBLE_ROWS);
  return (
    <Card className="flex flex-col">
      <ListHeader icon={<TriangleAlert className="text-warning-strong" aria-hidden />} title="Stok Menipis" note={items.length > 0 ? `${items.length} barang` : undefined} />
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Semua stok aman.</p>
      ) : (
        <ul className="mb-3 divide-y divide-border/70">
          {rows.map((item) => {
            const critical = stockSeverity(item.stock, item.minStock) === "kritis";
            const SeverityIcon = critical ? OctagonAlert : TriangleAlert;
            return (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <PartThumb name={item.name} category={item.category} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium break-words text-ink">{item.name}</span>
                  <span className="tabular block text-xs text-muted">
                    Stok <strong className="font-semibold text-ink">{item.stock}</strong> · min. {item.minStock} {item.unit}
                  </span>
                </span>
                <span
                  className={cx(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
                    critical ? "bg-danger-soft text-danger-strong" : "bg-warning-soft text-warning-strong",
                  )}
                >
                  <SeverityIcon className="size-3.5" aria-hidden />
                  {critical ? "Kritis" : "Menipis"}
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
