/**
 * Utilitas agregasi & ekspor CSV modul Laporan (Phase 6).
 * Seluruh peringkat terlaris diurutkan menggunakan manual `bubbleSort`.
 */

import { EksporGagalError } from "@/domain/errors";
import { bubbleSort } from "@/domain/sorting/bubbleSort";

export type ReportTransactionInput = {
  id: string;
  invoiceNumber: string;
  createdAtLabel: string;
  dateKey: string;
  dateShortLabel: string;
  workOrderCode: string | null;
  customerName: string;
  method: string;
  subtotal: number;
  discount: number;
  total: number;
  items: ReadonlyArray<{
    type: "JASA" | "SPAREPART";
    name: string;
    quantity: number;
    subtotal: number;
  }>;
};

export type RankedProductRow = {
  name: string;
  quantity: number;
  revenue: number;
};

/**
 * Agregasi item terjual berdasarkan tipe (`SPAREPART` atau `JASA`) dan urutkan
 * menurun memakai `bubbleSort` manual (terlaris di atas).
 */
export function rankTopItems(
  transactions: readonly ReportTransactionInput[],
  type: "SPAREPART" | "JASA",
  limit = 8,
): RankedProductRow[] {
  const map = new Map<string, RankedProductRow>();
  for (const tx of transactions) {
    for (const item of tx.items) {
      if (item.type !== type) continue;
      const existing = map.get(item.name);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.subtotal;
      } else {
        map.set(item.name, {
          name: item.name,
          quantity: item.quantity,
          revenue: item.subtotal,
        });
      }
    }
  }
  const sorted = bubbleSort(Array.from(map.values()), (row) => row.quantity, "desc").result;
  return sorted.slice(0, limit);
}

/**
 * Hitung ringkasan KPI Laporan: omzet = Σ(total transaksi lunas), transaksi, rata-rata, dan mobil diservis.
 */
export function summarizeReportMetrics(transactions: readonly ReportTransactionInput[]): {
  totalRevenue: number;
  transactionCount: number;
  averageTransaction: number;
  servicedCarsCount: number;
} {
  let totalRevenue = 0;
  let servicedCarsCount = 0;
  for (const tx of transactions) {
    totalRevenue += tx.total;
    if (tx.workOrderCode) servicedCarsCount += 1;
  }
  const transactionCount = transactions.length;
  const averageTransaction = transactionCount > 0 ? Math.round(totalRevenue / transactionCount) : 0;
  return { totalRevenue, transactionCount, averageTransaction, servicedCarsCount };
}

/**
 * Amankan satu sel CSV (tanda kutip ganda, koma, dan baris baru).
 */
function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Susun isi file CSV laporan transaksi lengkap dengan BOM UTF-8 agar rapi di Excel Indonesia.
 *
 * @throws EksporGagalError bila terjadi kesalahan saat membentuk data CSV
 */
export function buildReportCsv(transactions: readonly ReportTransactionInput[]): string {
  try {
    if (!Array.isArray(transactions)) {
      throw new EksporGagalError();
    }
    const header = [
      "No. Nota",
      "Tanggal",
      "No. Work Order",
      "Pelanggan",
      "Metode Bayar",
      "Subtotal (Rp)",
      "Diskon (Rp)",
      "Total (Rp)",
    ];
    const rows = transactions.map((tx) =>
      [
        tx.invoiceNumber,
        tx.createdAtLabel,
        tx.workOrderCode ?? "Penjualan Langsung",
        tx.customerName,
        tx.method,
        tx.subtotal,
        tx.discount,
        tx.total,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    return `\uFEFF${[header.join(","), ...rows].join("\r\n")}\r\n`;
  } catch (error) {
    if (error instanceof EksporGagalError) throw error;
    throw new EksporGagalError();
  }
}
