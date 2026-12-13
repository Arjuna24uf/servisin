import "server-only";

import { addDays, wibDayRange } from "@/domain/dates";
import { bubbleSort, sortBy } from "@/domain/sorting/bubbleSort";
import { toKanbanColumn, type KanbanColumn } from "@/domain/work-order/status";
import { prisma } from "@/server/db";

/** Ringkasan angka satu hari. */
export type DaySummary = { revenue: number; transactionCount: number };

/** Satu baris "Servis Berjalan". */
export type CurrentService = {
  id: string;
  code: string;
  plateNumber: string;
  vehicle: string;
  job: string;
  mechanic: string | null;
  column: KanbanColumn;
};

/** Satu baris "Sparepart Terlaris". */
export type TopSparepart = { id: string; name: string; category: string; quantitySold: number; unit: string };

/** Satu baris "Stok Menipis". */
export type LowStockItem = { id: string; code: string; name: string; category: string; stock: number; minStock: number; unit: string };

/** Semua data Beranda. */
export type DashboardData = {
  workshopName: string;
  isDemo: boolean;
  dailyRevenueTarget: number;
  selected: DaySummary;
  previous: DaySummary;
  carsInWorkshop: number;
  activeWorkOrders: number;
  statusCounts: Record<KanbanColumn, number>;
  currentServices: CurrentService[];
  topSpareparts: TopSparepart[];
  /** Statistik bubble sort saat mengurutkan sparepart terlaris (untuk ditunjukkan). */
  topSparepartsSortStats: { comparisons: number; swaps: number; passes: number };
  lowStock: LowStockItem[];
  hasAnyActivity: boolean;
};

/** Rentang hari untuk "Sparepart Terlaris". */
export const TOP_SPAREPART_DAYS = 30;

const OPEN_STATUSES = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN"] as const;

/**
 * Omzet & jumlah transaksi lunas pada satu hari WIB.
 * Omzet = jumlah total transaksi yang sudah punya pembayaran.
 */
async function getDaySummary(date: Date): Promise<DaySummary> {
  const { start, end } = wibDayRange(date);
  const result = await prisma.transaction.aggregate({
    where: { createdAt: { gte: start, lt: end }, payment: { isNot: null } },
    _sum: { total: true },
    _count: { _all: true },
  });
  return { revenue: result._sum.total ?? 0, transactionCount: result._count._all };
}

/**
 * Jumlah WO per kolom kanban. "Lunas" dihitung untuk hari yang dipilih saja,
 * empat kolom lain adalah kondisi saat ini.
 */
async function getStatusCounts(date: Date): Promise<Record<KanbanColumn, number>> {
  const { start, end } = wibDayRange(date);
  const [open, finishedUnpaid, paidOnDay] = await Promise.all([
    prisma.workOrder.groupBy({ by: ["workStatus"], where: { workStatus: { in: [...OPEN_STATUSES] } }, _count: { _all: true } }),
    prisma.workOrder.count({ where: { workStatus: "SELESAI", paymentStatus: "BELUM_BAYAR" } }),
    prisma.transaction.count({ where: { workOrderId: { not: null }, createdAt: { gte: start, lt: end }, payment: { isNot: null } } }),
  ]);
  const counts: Record<KanbanColumn, number> = { ANTRE: 0, TUNGGU_ACC: 0, DIKERJAKAN: 0, SELESAI: finishedUnpaid, LUNAS: paidOnDay };
  for (const row of open) counts[row.workStatus as KanbanColumn] = row._count._all;
  return counts;
}

/**
 * WO yang mobilnya masih di bengkel (belum lunas & belum batal), urut dari
 * yang paling lama masuk memakai bubble sort.
 */
async function getCurrentServices(): Promise<CurrentService[]> {
  const rows = await prisma.workOrder.findMany({
    where: { OR: [{ workStatus: { in: [...OPEN_STATUSES] } }, { workStatus: "SELESAI", paymentStatus: "BELUM_BAYAR" }] },
    select: {
      id: true,
      code: true,
      createdAt: true,
      complaint: true,
      workStatus: true,
      paymentStatus: true,
      vehicle: { select: { plateNumber: true, brand: true, model: true } },
      mechanic: { select: { name: true } },
      items: { where: { type: "JASA" }, select: { name: true } },
    },
  });
  const sorted = sortBy(rows, (row) => row.createdAt, "asc");
  return sorted.map((row) => ({
    id: row.id,
    code: row.code,
    plateNumber: row.vehicle.plateNumber,
    vehicle: `${row.vehicle.brand} ${row.vehicle.model}`,
    job: row.items.length > 0 ? row.items.map((item) => item.name).join(", ") : row.complaint,
    mechanic: row.mechanic?.name ?? null,
    column: toKanbanColumn(row.workStatus, row.paymentStatus) ?? "ANTRE",
  }));
}

/**
 * Sparepart paling laku dalam 30 hari terakhir. Database hanya menjumlahkan;
 * PENGURUTAN dilakukan dengan bubble sort (ketentuan tugas).
 */
async function getTopSpareparts(date: Date, limit = 5): Promise<{ items: TopSparepart[]; stats: DashboardData["topSparepartsSortStats"] }> {
  const { end } = wibDayRange(date);
  const since = addDays(end, -TOP_SPAREPART_DAYS);
  const sums = await prisma.transactionItem.groupBy({
    by: ["sparepartId"],
    where: { type: "SPAREPART", sparepartId: { not: null }, transaction: { createdAt: { gte: since, lt: end }, payment: { isNot: null } } },
    _sum: { quantity: true },
  });
  const parts = await prisma.sparepart.findMany({
    where: { id: { in: sums.map((row) => row.sparepartId!) } },
    select: { id: true, name: true, category: true, unit: true },
  });
  const merged: TopSparepart[] = sums.flatMap((row) => {
    const part = parts.find((p) => p.id === row.sparepartId);
    return part ? [{ ...part, quantitySold: row._sum.quantity ?? 0 }] : [];
  });
  const { result, comparisons, swaps, passes } = bubbleSort(merged, (item) => item.quantitySold, "desc");
  return { items: result.slice(0, limit), stats: { comparisons, swaps, passes } };
}

/**
 * Sparepart aktif dengan stok <= stok minimum, paling kritis di atas
 * (rasio stok/minimum terkecil, diurutkan bubble sort).
 */
async function getLowStock(): Promise<LowStockItem[]> {
  const rows = await prisma.sparepart.findMany({
    where: { isActive: true, stock: { lte: prisma.sparepart.fields.minStock } },
    select: { id: true, code: true, name: true, category: true, stock: true, minStock: true, unit: true },
  });
  return sortBy(rows, (row) => (row.minStock === 0 ? 0 : row.stock / row.minStock), "asc");
}

/**
 * Kumpulkan seluruh data Beranda untuk tanggal yang dipilih.
 */
export async function getDashboardData(date: Date): Promise<DashboardData> {
  const [setting, selected, previous, statusCounts, currentServices, top, lowStock, totalWorkOrders] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 } }),
    getDaySummary(date),
    getDaySummary(addDays(date, -1)),
    getStatusCounts(date),
    getCurrentServices(),
    getTopSpareparts(date),
    getLowStock(),
    prisma.workOrder.count(),
  ]);

  return {
    workshopName: setting?.name ?? "Bengkel",
    isDemo: setting?.demoData ?? false,
    dailyRevenueTarget: setting?.dailyRevenueTarget ?? 0,
    selected,
    previous,
    carsInWorkshop: currentServices.length,
    activeWorkOrders: statusCounts.ANTRE + statusCounts.TUNGGU_ACC + statusCounts.DIKERJAKAN,
    statusCounts,
    currentServices,
    topSpareparts: top.items,
    topSparepartsSortStats: top.stats,
    lowStock,
    hasAnyActivity: totalWorkOrders > 0 || selected.transactionCount > 0,
  };
}
