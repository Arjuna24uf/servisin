/**
 * Query server untuk halaman Lab Bubble Sort (Phase 6).
 * Mengambil data bengkel nyata dari database untuk divisualisasikan langkah demi langkah.
 */

import { prisma } from "@/server/db";

export type LabDatasetKey = "terlaris" | "stok" | "harga" | "km";

export type LabBarItem = {
  id: string;
  label: string;
  value: number;
  unit: string;
};

export type BubbleSortLabData = {
  demoData: boolean;
  datasets: Record<LabDatasetKey, { title: string; unit: string; items: LabBarItem[] }>;
};

/**
 * Acak urutan secara deterministik agar tampilan awal Lab selalu tidak terurut
 * sehingga proses Bubble Sort terlihat jelas saat tombol Putar / Langkah ditekan.
 */
function deterministicUnsort<T>(items: readonly T[]): T[] {
  const copy = [...items];
  if (copy.length < 3) return copy;
  const order = [2, 0, 4, 1, 5, 3];
  const out: T[] = [];
  for (const idx of order) {
    if (idx < copy.length) out.push(copy[idx]);
  }
  for (let i = 0; i < copy.length; i++) {
    if (!order.includes(i)) out.push(copy[i]);
  }
  return out;
}

/**
 * Singkat nama item agar pas di bawah batang grafik tanpa terpotong.
 */
function shortenLabel(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const words = cleaned.split(/\s+/);
  return words.slice(0, 2).join(" ");
}

/**
 * Ambil 4 dataset bengkel asli untuk Lab Bubble Sort.
 */
export async function getBubbleSortLabData(): Promise<BubbleSortLabData> {
  const [workshop, soldItems, spareparts, vehicles] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
    prisma.transactionItem.groupBy({
      by: ["name"],
      where: { type: "SPAREPART" },
      _sum: { quantity: true },
    }),
    prisma.sparepart.findMany({
      where: { isActive: true },
      take: 6,
      orderBy: { code: "asc" },
      select: { id: true, name: true, stock: true, sellingPrice: true },
    }),
    prisma.vehicle.findMany({
      take: 6,
      orderBy: { createdAt: "asc" },
      select: { id: true, plateNumber: true, model: true, lastOdometer: true },
    }),
  ]);

  const topSold: LabBarItem[] = deterministicUnsort(
    soldItems.slice(0, 6).map((row, idx) => ({
      id: `sold-${idx}`,
      label: shortenLabel(row.name),
      value: row._sum.quantity ?? 0,
      unit: "pcs",
    })),
  );

  // Fallback aman bila belum ada transaksi sama sekali
  const terlarisItems: LabBarItem[] =
    topSold.length >= 3
      ? topSold
      : deterministicUnsort(
          spareparts.map((part) => ({
            id: `part-sold-${part.id}`,
            label: shortenLabel(part.name),
            value: Math.max(part.stock, 1),
            unit: "pcs",
          })),
        );

  const stokItems: LabBarItem[] = deterministicUnsort(
    spareparts.map((part) => ({
      id: `stok-${part.id}`,
      label: shortenLabel(part.name),
      value: part.stock,
      unit: "pcs",
    })),
  );

  const hargaItems: LabBarItem[] = deterministicUnsort(
    spareparts.map((part) => ({
      id: `harga-${part.id}`,
      label: shortenLabel(part.name),
      value: Math.round(part.sellingPrice / 1_000),
      unit: "rb",
    })),
  );

  const kmItems: LabBarItem[] = deterministicUnsort(
    vehicles.map((v) => ({
      id: `km-${v.id}`,
      label: v.plateNumber,
      value: Math.round(v.lastOdometer / 1_000),
      unit: "rb km",
    })),
  );

  return {
    demoData: workshop?.demoData ?? false,
    datasets: {
      terlaris: { title: "Sparepart Terlaris", unit: "pcs", items: terlarisItems },
      stok: { title: "Stok Sparepart", unit: "pcs", items: stokItems },
      harga: { title: "Harga Sparepart (Ribu Rp)", unit: "rb", items: hargaItems },
      km: { title: "KM Kendaraan (Ribu km)", unit: "rb km", items: kmItems },
    },
  };
}
