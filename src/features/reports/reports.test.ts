import { describe, expect, it } from "vitest";
import { EksporGagalError } from "@/domain/errors";
import {
  buildReportCsv,
  rankTopItems,
  summarizeReportMetrics,
  type ReportTransactionInput,
} from "./format";

const SAMPLE_TXS: ReportTransactionInput[] = [
  {
    id: "tx-1",
    invoiceNumber: "INV-20261212-001",
    createdAtLabel: "12 Des 2026, 10.00",
    dateKey: "2026-12-12",
    dateShortLabel: "12 Des",
    workOrderCode: "WO-20261212-001",
    customerName: "Budi, Santoso",
    method: "TUNAI",
    subtotal: 600_000,
    discount: 60_000,
    total: 540_000,
    items: [
      { type: "SPAREPART", name: "Oli Mesin 10W-40", quantity: 4, subtotal: 500_000 },
      { type: "JASA", name: "Ganti Oli", quantity: 1, subtotal: 100_000 },
    ],
  },
  {
    id: "tx-2",
    invoiceNumber: "INV-20261213-001",
    createdAtLabel: "13 Des 2026, 11.00",
    dateKey: "2026-12-13",
    dateShortLabel: "13 Des",
    workOrderCode: null,
    customerName: "Pembeli Langsung",
    method: "QRIS",
    subtotal: 170_000,
    discount: 0,
    total: 170_000,
    items: [
      { type: "SPAREPART", name: "Filter Oli", quantity: 2, subtotal: 170_000 },
    ],
  },
  {
    id: "tx-3",
    invoiceNumber: "INV-20261213-002",
    createdAtLabel: "13 Des 2026, 14.00",
    dateKey: "2026-12-13",
    dateShortLabel: "13 Des",
    workOrderCode: "WO-20261213-002",
    customerName: "Siti Rahma",
    method: "TRANSFER",
    subtotal: 455_000,
    discount: 0,
    total: 455_000,
    items: [
      { type: "SPAREPART", name: "Filter Oli", quantity: 3, subtotal: 255_000 },
      { type: "JASA", name: "Ganti Oli", quantity: 1, subtotal: 100_000 },
      { type: "JASA", name: "Tune Up", quantity: 1, subtotal: 100_000 },
    ],
  },
];

describe("agregasi & ekspor laporan", () => {
  it("menghitung omzet persis sama dengan jumlah transaksi lunas", () => {
    const metrics = summarizeReportMetrics(SAMPLE_TXS);
    expect(metrics.totalRevenue).toBe(540_000 + 170_000 + 455_000);
    expect(metrics.transactionCount).toBe(3);
    expect(metrics.averageTransaction).toBe(Math.round(1_165_000 / 3));
    expect(metrics.servicedCarsCount).toBe(2);
  });

  it("mengurutkan peringkat terlaris sparepart dan jasa dengan bubble sort menurun", () => {
    const parts = rankTopItems(SAMPLE_TXS, "SPAREPART");
    expect(parts[0]).toEqual({ name: "Filter Oli", quantity: 5, revenue: 425_000 });
    expect(parts[1]).toEqual({ name: "Oli Mesin 10W-40", quantity: 4, revenue: 500_000 });

    const services = rankTopItems(SAMPLE_TXS, "JASA");
    expect(services[0].name).toBe("Ganti Oli");
    expect(services[0].quantity).toBe(2);
  });

  it("membentuk CSV valid dengan escape koma dan melempar EksporGagalError bila input rusak", () => {
    const csv = buildReportCsv(SAMPLE_TXS);
    expect(csv.startsWith("\uFEFFNo. Nota,Tanggal")).toBe(true);
    expect(csv).toContain('"Budi, Santoso"');
    expect(csv).toContain("INV-20261213-002");

    expect(() => buildReportCsv(null as unknown as ReportTransactionInput[])).toThrow(EksporGagalError);
  });
});
