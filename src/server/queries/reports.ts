/**
 * Query server untuk modul Laporan (Phase 6 — khusus Admin).
 */

import {
  addDays,
  formatDayMonthYear,
  formatShortDate,
  formatTime,
  parseWibDate,
  startOfWibDay,
  toIsoDateWib,
} from "@/domain/dates";
import { validateField } from "@/domain/validation";
import {
  rankTopItems,
  summarizeReportMetrics,
  type RankedProductRow,
  type ReportTransactionInput,
} from "@/features/reports/format";
import { prisma } from "@/server/db";

export type ReportPreset = "bulan-ini" | "7-hari" | "14-hari" | "semua" | "kustom";

export type DailyRevenuePoint = {
  dateKey: string;
  shortLabel: string;
  fullDateLabel: string;
  revenue: number;
  transactions: number;
};

export type ReportPageData = {
  demoData: boolean;
  preset: ReportPreset;
  fromIso: string;
  toIso: string;
  rangeLabel: string;
  metrics: {
    totalRevenue: number;
    revenueDeltaPercent: number | null;
    transactionCount: number;
    transactionDeltaCount: number | null;
    averageTransaction: number;
    servicedCarsCount: number;
  };
  dailySeries: DailyRevenuePoint[];
  topSpareparts: RankedProductRow[];
  topServices: RankedProductRow[];
  transactions: ReportTransactionInput[];
};

/**
 * Tentukan rentang tanggal WIB dari parameter URL (`preset`, `dari`, `sampai`).
 */
export function resolveReportRange(params: {
  preset?: string;
  dari?: string;
  sampai?: string;
}): { preset: ReportPreset; start: Date; endExclusive: Date; fromIso: string; toIso: string } {
  const todayStart = startOfWibDay(new Date());
  const todayIso = toIsoDateWib(todayStart);

  // Cek rentang kustom berbasis validasi Regex `isoDate`
  const fromCheck = params.dari ? validateField("isoDate", params.dari) : null;
  const toCheck = params.sampai ? validateField("isoDate", params.sampai) : null;
  if (fromCheck?.valid && toCheck?.valid && (!params.preset || params.preset === "kustom")) {
    const parsedFrom = parseWibDate(fromCheck.value);
    const parsedTo = parseWibDate(toCheck.value);
    if (parsedFrom && parsedTo) {
      const [lo, hi] = parsedFrom <= parsedTo ? [parsedFrom, parsedTo] : [parsedTo, parsedFrom];
      const start = startOfWibDay(lo);
      const endExclusive = addDays(startOfWibDay(hi), 1);
      return {
        preset: "kustom",
        start,
        endExclusive,
        fromIso: toIsoDateWib(start),
        toIso: toIsoDateWib(startOfWibDay(hi)),
      };
    }
  }

  const preset: ReportPreset =
    params.preset === "7-hari" ||
    params.preset === "14-hari" ||
    params.preset === "semua" ||
    params.preset === "bulan-ini"
      ? params.preset
      : "14-hari";

  if (preset === "7-hari") {
    const start = addDays(todayStart, -6);
    return { preset, start, endExclusive: addDays(todayStart, 1), fromIso: toIsoDateWib(start), toIso: todayIso };
  }
  if (preset === "bulan-ini") {
    const start = addDays(todayStart, -29);
    return { preset, start, endExclusive: addDays(todayStart, 1), fromIso: toIsoDateWib(start), toIso: todayIso };
  }
  if (preset === "semua") {
    const start = addDays(todayStart, -89);
    return { preset, start, endExclusive: addDays(todayStart, 1), fromIso: toIsoDateWib(start), toIso: todayIso };
  }

  // Default: 14 Hari Terakhir agar kurva grafik omzet langsung dinamis penuh kiri-ke-kanan
  const start = addDays(todayStart, -13);
  return { preset: "14-hari", start, endExclusive: addDays(todayStart, 1), fromIso: toIsoDateWib(start), toIso: todayIso };
}

/**
 * Ambil seluruh data Laporan (KPI, delta periode sebelumnya, grafik harian, peringkat bubble sort, daftar transaksi).
 */
export async function getReportPageData(params: {
  preset?: string;
  dari?: string;
  sampai?: string;
}): Promise<ReportPageData> {
  const { preset, start, endExclusive, fromIso, toIso } = resolveReportRange(params);
  const periodDays = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
  const prevStart = addDays(start, -periodDays);
  const prevEnd = start;

  const [workshop, currentTxs, prevTxs] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
    prisma.transaction.findMany({
      where: { createdAt: { gte: start, lt: endExclusive } },
      orderBy: { createdAt: "desc" },
      include: {
        workOrder: { select: { code: true } },
        customer: { select: { name: true } },
        payment: { select: { method: true } },
        items: { select: { type: true, name: true, quantity: true, subtotal: true } },
      },
    }),
    prisma.transaction.findMany({
      where: { createdAt: { gte: prevStart, lt: prevEnd } },
      select: { total: true },
    }),
  ]);

  const transactions: ReportTransactionInput[] = currentTxs.map((tx) => ({
    id: tx.id,
    invoiceNumber: tx.invoiceNumber,
    createdAtLabel: `${formatDayMonthYear(tx.createdAt)}, ${formatTime(tx.createdAt)}`,
    dateKey: toIsoDateWib(tx.createdAt),
    dateShortLabel: formatShortDate(tx.createdAt),
    workOrderCode: tx.workOrder?.code ?? null,
    customerName: tx.customer?.name ?? "Pembeli Langsung",
    method: tx.payment?.method ?? "TUNAI",
    subtotal: tx.subtotal,
    discount: tx.discount,
    total: tx.total,
    items: tx.items,
  }));

  const summary = summarizeReportMetrics(transactions);
  const prevRevenue = prevTxs.reduce((acc, tx) => acc + tx.total, 0);
  const prevCount = prevTxs.length;

  const revenueDeltaPercent =
    prevRevenue > 0
      ? Math.round(((summary.totalRevenue - prevRevenue) / prevRevenue) * 1000) / 10
      : null;
  const transactionDeltaCount = prevCount > 0 ? summary.transactionCount - prevCount : null;

  // Bangun seri harian penuh agar grafik kontinyu
  const dailyMap = new Map<string, { revenue: number; transactions: number }>();
  for (const tx of transactions) {
    const entry = dailyMap.get(tx.dateKey) ?? { revenue: 0, transactions: 0 };
    entry.revenue += tx.total;
    entry.transactions += 1;
    dailyMap.set(tx.dateKey, entry);
  }

  // Batasi titik grafik maksimal 31 hari terakhir dalam rentang agar tetap tajam dibaca
  const chartDays = Math.min(periodDays, 31);
  const chartStart = addDays(endExclusive, -chartDays);
  const dailySeries: DailyRevenuePoint[] = [];
  for (let i = 0; i < chartDays; i++) {
    const dayDate = addDays(chartStart, i);
    const key = toIsoDateWib(dayDate);
    const bucket = dailyMap.get(key) ?? { revenue: 0, transactions: 0 };
    dailySeries.push({
      dateKey: key,
      shortLabel: formatShortDate(dayDate),
      fullDateLabel: formatDayMonthYear(dayDate),
      revenue: bucket.revenue,
      transactions: bucket.transactions,
    });
  }

  const topSpareparts = rankTopItems(transactions, "SPAREPART", 6);
  const topServices = rankTopItems(transactions, "JASA", 6);

  const endDisplay = addDays(endExclusive, -1);
  const rangeLabel = `${formatDayMonthYear(start)} – ${formatDayMonthYear(endDisplay)}`;

  return {
    demoData: workshop?.demoData ?? false,
    preset,
    fromIso,
    toIso,
    rangeLabel,
    metrics: {
      totalRevenue: summary.totalRevenue,
      revenueDeltaPercent,
      transactionCount: summary.transactionCount,
      transactionDeltaCount,
      averageTransaction: summary.averageTransaction,
      servicedCarsCount: summary.servicedCarsCount,
    },
    dailySeries,
    topSpareparts,
    topServices,
    transactions,
  };
}
