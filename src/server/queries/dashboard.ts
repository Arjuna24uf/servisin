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
 * Kumpulkan seluruh data Beranda untuk tanggal yang dipilih dalam 1 gelombang
 * query paralel (tanpa query berantai dan tanpa query transaksi berulang).
 */
export async function getDashboardData(date: Date): Promise<DashboardData> {
  const { start: selectedStart, end: selectedEnd } = wibDayRange(date);
  const firstSeriesDay = addDays(startOfWibDay(date), -(REVENUE_SERIES_DAYS - 1));
  const topSince = addDays(selectedEnd, -TOP_SPAREPART_DAYS);

  const [setting, recentTransactions, currentServices, topSums, activeParts, totalWorkOrders, finishedCount] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { name: true, demoData: true, dailyRevenueTarget: true } }),
    prisma.transaction.findMany({
      where: { createdAt: { gte: firstSeriesDay, lt: selectedEnd }, payment: { isNot: null } },
      select: { createdAt: true, total: true, workOrderId: true },
    }),
    getCurrentServices(),
    prisma.transactionItem.groupBy({
      by: ["sparepartId"],
      where: { type: "SPAREPART", sparepartId: { not: null }, transaction: { createdAt: { gte: topSince, lt: selectedEnd }, payment: { isNot: null } } },
      _sum: { quantity: true },
    }),
    prisma.sparepart.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, category: true, stock: true, minStock: true, unit: true },
    }),
    prisma.workOrder.count(),
    getFinishedCount(date),
  ]);

  // Hitung omzet 7 hari, hari terpilih, hari sebelumnya, dan jumlah WO lunas dari 1 query transaksi
  const selectedIso = toIsoDateWib(selectedStart);
  const previousIso = toIsoDateWib(addDays(selectedStart, -1));
  const dailyTotals = new Map<string, number>();
  const selected: DaySummary = { revenue: 0, transactionCount: 0 };
  const previous: DaySummary = { revenue: 0, transactionCount: 0 };
  let paidWorkOrders = 0;

  for (const row of recentTransactions) {
    const key = toIsoDateWib(row.createdAt);
    dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + row.total);
    if (key === selectedIso) {
      selected.revenue += row.total;
      selected.transactionCount += 1;
      if (row.workOrderId !== null) paidWorkOrders += 1;
    } else if (key === previousIso) {
      previous.revenue += row.total;
      previous.transactionCount += 1;
    }
  }

  const revenueSeries: RevenuePoint[] = Array.from({ length: REVENUE_SERIES_DAYS }, (_, index) => {
    const day = addDays(firstSeriesDay, index);
    const noon = new Date(day.getTime() + 12 * 60 * 60 * 1000);
    const isoDate = toIsoDateWib(noon);
    return { date: noon, isoDate, revenue: dailyTotals.get(isoDate) ?? 0 };
  });

  // Sparepart terlaris & stok menipis dari 1 query sparepart + Bubble Sort manual
  const partMap = new Map(activeParts.map((part) => [part.id, part]));
  const mergedTop: TopSparepart[] = topSums.flatMap((row) => {
    const part = row.sparepartId ? partMap.get(row.sparepartId) : undefined;
    return part ? [{ id: part.id, name: part.name, category: part.category, unit: part.unit, quantitySold: row._sum.quantity ?? 0 }] : [];
  });
  const topSorted = bubbleSort(mergedTop, (item) => item.quantitySold, "desc");
  const lowStock = sortBy(
    activeParts.filter((part) => part.stock <= part.minStock),
    (row) => (row.minStock === 0 ? 0 : row.stock / row.minStock),
    "asc",
  );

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
    topSpareparts: topSorted.result.slice(0, 5),
    topSparepartsSortStats: {
      comparisons: topSorted.comparisons,
      swaps: topSorted.swaps,
      passes: topSorted.passes,
    },
    lowStock,
    hasAnyActivity: totalWorkOrders > 0 || selected.transactionCount > 0,
  };
}
