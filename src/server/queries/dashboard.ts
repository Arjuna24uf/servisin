import "server-only";

import { addDays, startOfWibDay, toIsoDateWib, wibDayRange } from "@/domain/dates";
import { bubbleSort, sortBy } from "@/domain/sorting/bubbleSort";
import { toKanbanColumn, type KanbanColumn } from "@/domain/work-order/status";
import { summarizeWorkshop } from "@/features/dashboard/metrics";
import { prisma } from "@/server/db";

/** Ringkasan angka satu hari. */
export type DaySummary = { revenue: number; transactionCount: number };

/** Satu baris "Servis Berjalan". */
export type CurrentService = {
  id: string;
  code: string;
  vehicleId: string;
  plateNumber: string;
  vehicle: string;
  job: string;
  mechanic: string | null;
  column: KanbanColumn;
  /** Waktu mobil masuk (WO dibuat). */
  createdAt: Date;
};

/** Omzet satu hari untuk grafik mini. */
export type RevenuePoint = { date: Date; isoDate: string; revenue: number };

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
  /** Omzet 7 hari terakhir s.d. tanggal terpilih, urut lama → baru. */
  revenueSeries: RevenuePoint[];
  /** Jumlah MOBIL berbeda yang masih di bengkel (kondisi saat ini). */
  vehiclesInWorkshop: number;
  /** Jumlah WO Antre + Tunggu ACC + Dikerjakan (kondisi saat ini). */
  activeWorkOrders: number;
  /** Jumlah WO Selesai yang belum dibayar (kondisi saat ini). */
  readyToPayWorkOrders: number;
  /** Jumlah WO yang berubah menjadi Selesai pada tanggal terpilih. */
  finishedWorkOrders: number;
  /**
   * Jumlah WO per status. Antre–Selesai = kondisi saat ini;
   * Lunas = WO yang dibayar pada tanggal terpilih.
   */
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
 * Jumlah WO yang DIBAYAR pada hari WIB tersebut (kolom "Lunas").
 */
async function getPaidWorkOrderCount(date: Date): Promise<number> {
  const { start, end } = wibDayRange(date);
  return prisma.transaction.count({ where: { workOrderId: { not: null }, createdAt: { gte: start, lt: end }, payment: { isNot: null } } });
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
      vehicleId: true,
      vehicle: { select: { plateNumber: true, brand: true, model: true } },
      mechanic: { select: { name: true } },
      items: { where: { type: "JASA" }, select: { name: true } },
    },
  });
  const sorted = sortBy(rows, (row) => row.createdAt, "asc");
  return sorted.map((row) => ({
    id: row.id,
    code: row.code,
    vehicleId: row.vehicleId,
    plateNumber: row.vehicle.plateNumber,
    vehicle: `${row.vehicle.brand} ${row.vehicle.model}`,
    job: row.items.length > 0 ? row.items.map((item) => item.name).join(", ") : row.complaint,
    mechanic: row.mechanic?.name ?? null,
    column: toKanbanColumn(row.workStatus, row.paymentStatus) ?? "ANTRE",
    createdAt: row.createdAt,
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
 * Jumlah WO berbeda yang statusnya berubah menjadi SELESAI pada hari WIB
 * tersebut (dari riwayat status).
 */
async function getFinishedCount(date: Date): Promise<number> {
  const { start, end } = wibDayRange(date);
  const rows = await prisma.workOrderStatusHistory.groupBy({
    by: ["workOrderId"],
    where: { toStatus: "SELESAI", changedAt: { gte: start, lt: end } },
  });
  return rows.length;
}

/** Jumlah hari pada grafik omzet mini. */
export const REVENUE_SERIES_DAYS = 7;

/**
 * Omzet per hari (WIB) selama 7 hari yang berakhir di `date`. Hari tanpa
 * transaksi tetap muncul dengan nilai 0 supaya grafik tidak menipu.
 */
async function getRevenueSeries(date: Date): Promise<RevenuePoint[]> {
  const firstDay = addDays(startOfWibDay(date), -(REVENUE_SERIES_DAYS - 1));
  const { end } = wibDayRange(date);
  const rows = await prisma.transaction.findMany({
    where: { createdAt: { gte: firstDay, lt: end }, payment: { isNot: null } },
    select: { createdAt: true, total: true },
  });
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = toIsoDateWib(row.createdAt);
    totals.set(key, (totals.get(key) ?? 0) + row.total);
  }
  return Array.from({ length: REVENUE_SERIES_DAYS }, (_, index) => {
    const day = addDays(firstDay, index);
    // Pakai jam 12.00 WIB supaya label hari tidak bergeser karena zona waktu.
    const noon = new Date(day.getTime() + 12 * 60 * 60 * 1000);
    const isoDate = toIsoDateWib(noon);
    return { date: noon, isoDate, revenue: totals.get(isoDate) ?? 0 };
  });
}

/**
 * Kumpulkan seluruh data Beranda untuk tanggal yang dipilih.
 */
export async function getDashboardData(date: Date): Promise<DashboardData> {
  const [setting, selected, previous, paidWorkOrders, currentServices, top, lowStock, totalWorkOrders, revenueSeries, finishedCount] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 } }),
    getDaySummary(date),
    getDaySummary(addDays(date, -1)),
    getPaidWorkOrderCount(date),
    getCurrentServices(),
    getTopSpareparts(date),
    getLowStock(),
    prisma.workOrder.count(),
    getRevenueSeries(date),
    getFinishedCount(date),
  ]);

  const snapshot = summarizeWorkshop(currentServices);

  return {
    workshopName: setting?.name ?? "Bengkel",
    isDemo: setting?.demoData ?? false,
    dailyRevenueTarget: setting?.dailyRevenueTarget ?? 0,
    selected,
    previous,
    revenueSeries,
    vehiclesInWorkshop: snapshot.vehiclesInWorkshop,
    activeWorkOrders: snapshot.activeWorkOrders,
    readyToPayWorkOrders: snapshot.readyToPayWorkOrders,
    finishedWorkOrders: finishedCount,
    statusCounts: { ...snapshot.openCounts, LUNAS: paidWorkOrders },
    currentServices,
    topSpareparts: top.items,
    topSparepartsSortStats: top.stats,
    lowStock,
    hasAnyActivity: totalWorkOrders > 0 || selected.transactionCount > 0,
  };
}
