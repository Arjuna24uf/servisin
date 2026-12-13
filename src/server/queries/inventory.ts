import "server-only";

import { formatMasterCode } from "@/domain/codes";
import { formatShortDate, formatTime } from "@/domain/dates";
import { sortBy } from "@/domain/sorting/bubbleSort";
import { prisma } from "@/server/db";

/** Satu baris sparepart di halaman Gudang. */
export type SparepartRow = {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minStock: number;
  /** Hanya diisi untuk ADMIN; null untuk KASIR (PRD 1.3). */
  purchasePrice: number | null;
  sellingPrice: number;
};

/** Satu baris jasa servis di halaman Gudang. */
export type ServiceRow = {
  id: string;
  code: string;
  name: string;
  price: number;
  estimatedMinutes: number;
  description: string | null;
};

/** Satu baris riwayat mutasi stok (InventoryMovement). */
export type StockMovementRow = {
  id: string;
  sparepartCode: string;
  sparepartName: string;
  unit: string;
  type: "MASUK" | "PENYESUAIAN" | "PENJUALAN" | "PEMAKAIAN_WO" | "RETUR";
  quantity: number;
  stockAfter: number;
  reference: string | null;
  description: string | null;
  userName: string;
  dateLabel: string;
};

/** Data lengkap halaman Gudang (Sparepart & Jasa). */
export type InventoryPageData = {
  isDemo: boolean;
  isAdmin: boolean;
  spareparts: SparepartRow[];
  services: ServiceRow[];
  movements: StockMovementRow[];
  nextSparepartCode: string;
  nextServiceCode: string;
};

/**
 * Cari nomor urut berikutnya untuk kode master SPR-NNN / JSA-NNN.
 */
function nextMasterSequence(codes: string[], prefix: "SPR" | "JSA"): string {
  let maxSeq = 0;
  for (const code of codes) {
    const match = new RegExp(`^${prefix}-(\\d{3})$`).exec(code);
    if (match) maxSeq = Math.max(maxSeq, Number(match[1]));
  }
  return formatMasterCode(prefix, maxSeq + 1);
}

/**
 * Format tanggal & jam WIB untuk log mutasi stok.
 */
function formatDateTimeWib(date: Date): string {
  const year = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", year: "numeric" }).format(date);
  return `${formatShortDate(date)} ${year}, ${formatTime(date)}`;
}

/**
 * Ambil seluruh data Gudang: sparepart, jasa, dan 50 mutasi stok terbaru.
 * Harga modal (`purchasePrice`) disaring di server untuk role Kasir.
 */
export async function getInventoryPageData(isAdmin: boolean): Promise<InventoryPageData> {
  const [setting, sparepartsRaw, servicesRaw, movementsRaw] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
    prisma.sparepart.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        unit: true,
        stock: true,
        minStock: true,
        purchasePrice: true,
        sellingPrice: true,
      },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        price: true,
        estimatedMinutes: true,
        description: true,
      },
    }),
    prisma.inventoryMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        quantity: true,
        stockAfter: true,
        reference: true,
        description: true,
        createdAt: true,
        sparepart: { select: { code: true, name: true, unit: true } },
        user: { select: { name: true } },
      },
    }),
  ]);

  const spareparts = sortBy(
    sparepartsRaw.map((part) => ({
      id: part.id,
      code: part.code,
      name: part.name,
      category: part.category,
      unit: part.unit,
      stock: part.stock,
      minStock: part.minStock,
      purchasePrice: isAdmin ? part.purchasePrice : null,
      sellingPrice: part.sellingPrice,
    })),
    (part) => part.code,
    "asc",
  );

  const services = sortBy(servicesRaw, (svc) => svc.code, "asc");

  const movements: StockMovementRow[] = movementsRaw.map((m) => ({
    id: m.id,
    sparepartCode: m.sparepart.code,
    sparepartName: m.sparepart.name,
    unit: m.sparepart.unit,
    type: m.type,
    quantity: m.quantity,
    stockAfter: m.stockAfter,
    reference: m.reference,
    description: m.description,
    userName: m.user.name,
    dateLabel: formatDateTimeWib(m.createdAt),
  }));

  return {
    isDemo: setting?.demoData ?? false,
    isAdmin,
    spareparts,
    services,
    movements,
    nextSparepartCode: nextMasterSequence(sparepartsRaw.map((p) => p.code), "SPR"),
    nextServiceCode: nextMasterSequence(servicesRaw.map((s) => s.code), "JSA"),
  };
}
