"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Car,
  Download,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { validateField } from "@/domain/validation";
import { cx } from "@/lib/cx";
import type { DailyRevenuePoint, ReportPageData, ReportPreset } from "@/server/queries/reports";

const PRESET_OPTIONS: ReadonlyArray<{ value: ReportPreset; label: string }> = [
  { value: "14-hari", label: "14 Hari Terakhir" },
  { value: "bulan-ini", label: "30 Hari Terakhir (Bulan Ini)" },
  { value: "7-hari", label: "7 Hari Terakhir" },
  { value: "semua", label: "90 Hari Terakhir" },
  { value: "kustom", label: "Rentang Kustom" },
];

/**
 * Format angka sumbu-Y grafik dalam satuan Juta (mis. 8.500.000 -> "8,5 jt").
 */
function formatAxisValue(rupiah: number): string {
  if (rupiah === 0) return "0";
  if (rupiah >= 1_000_000) {
    const jt = rupiah / 1_000_000;
    return `${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace(".", ",")} jt`;
  }
  return `${Math.round(rupiah / 1_000)} rb`;
}

/**
 * Grafik Omzet interaktif gaya Model A (panel bawah-tengah): kurva teal + area lembut + tooltip melayang.
 */
function RevenueAreaChart({ series }: { series: readonly DailyRevenuePoint[] }) {
  const gradientId = `report-area-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const peakIndex = series.reduce(
    (best, point, idx) => (point.revenue >= (series[best]?.revenue ?? 0) ? idx : best),
    Math.max(0, series.length - 1),
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeIdx = hoveredIdx ?? peakIndex;

  const maxRevenue = Math.max(...series.map((p) => p.revenue), 500_000);
  // Bulatkan skala atas agar rapi
  const step = maxRevenue >= 10_000_000 ? 5_000_000 : maxRevenue >= 2_000_000 ? 1_000_000 : 500_000;
  const yMax = Math.ceil(maxRevenue / step) * step;
  const yTicks = [yMax, Math.round(yMax * 0.66), Math.round(yMax * 0.33), 0];

  const count = Math.max(series.length, 1);
  const coords = series.map((point, index) => ({
    x: count === 1 ? 50 : 2 + (index / (count - 1)) * 96,
    y: 92 - (point.revenue / yMax) * 80,
  }));

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const area = `${coords[0]?.x ?? 2},92 ${polyline} ${coords[coords.length - 1]?.x ?? 98},92`;

  const xLabelStep = series.length <= 8 ? 1 : series.length <= 16 ? 2 : 5;
  const activePoint = series[activeIdx];
  const activeCoord = coords[activeIdx];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>Rp (Juta / Ribu)</span>
        {activePoint && (
          <span className="rounded-full bg-teal-soft px-2.5 py-0.5 font-semibold text-teal-strong">
            {activePoint.fullDateLabel}:{" "}
            <strong className="tabular font-extrabold">{formatRupiah(activePoint.revenue)}</strong>
            {" · "}
            {activePoint.transactions} transaksi
          </span>
        )}
      </div>

      <div className="grid grid-cols-[44px_1fr] gap-2">
        {/* Sumbu Y */}
        <div className="tabular flex h-[210px] flex-col justify-between py-2 text-right text-[11px] font-medium text-muted">
          {yTicks.map((tick) => (
            <span key={tick}>{formatAxisValue(tick)}</span>
          ))}
        </div>

        {/* Kanvas Grafik */}
        <div className="relative h-[210px] select-none" onPointerLeave={() => setHoveredIdx(null)}>
          {/* Garis bantu horizontal */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-2">
            {yTicks.map((tick) => (
              <div key={tick} className="border-b border-dashed border-border/80" />
            ))}
          </div>

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#128c8c" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#128c8c" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <polygon points={area} fill={`url(#${gradientId})`} />
            <polyline
              points={polyline}
              fill="none"
              stroke="#128c8c"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Titik aktif + Floating Dark Tooltip Callout persis Model A */}
          {activeCoord && activePoint && (
            <>
              <span
                className="pointer-events-none absolute top-2 bottom-2 w-px -translate-x-1/2 border-l border-dashed border-teal/55"
                style={{ left: `${activeCoord.x}%` }}
                aria-hidden
              />
              <span
                className="pointer-events-none absolute size-3.5 -translate-1/2 rounded-full bg-cta-orange ring-[3px] ring-surface shadow-sm"
                style={{ left: `${activeCoord.x}%`, top: `${activeCoord.y}%` }}
                aria-hidden
              />
              <div
                className="pointer-events-none absolute z-10 rounded-[10px] bg-navy px-2.5 py-1.5 text-white shadow-[0_10px_24px_-6px_rgb(13_41_48/0.45)]"
                style={{
                  left: `clamp(4px, calc(${activeCoord.x}% - 68px), calc(100% - 144px))`,
                  top: `clamp(2px, calc(${activeCoord.y}% - 52px), calc(100% - 54px))`,
                }}
              >
                <p className="text-[10px] font-medium whitespace-nowrap text-white/75">
                  {activePoint.fullDateLabel}
                </p>
                <p className="tabular text-xs font-extrabold whitespace-nowrap text-white">
                  {formatRupiah(activePoint.revenue)}
                </p>
              </div>
            </>
          )}

          {/* Area interaktif per hari */}
          <div className="absolute inset-0 flex">
            {series.map((point, index) => (
              <button
                key={point.dateKey}
                type="button"
                aria-label={`${point.fullDateLabel}: ${formatRupiah(point.revenue)}`}
                onPointerEnter={() => setHoveredIdx(index)}
                onFocus={() => setHoveredIdx(index)}
                className="h-full flex-1 cursor-pointer bg-transparent focus:outline-none"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Label Sumbu X */}
      <div className="ml-[52px] flex items-center justify-between text-[11px] font-medium text-muted">
        {series.map((point, index) => {
          const show = index === 0 || index === series.length - 1 || index % xLabelStep === 0;
          if (!show) return null;
          return (
            <span key={point.dateKey} className="whitespace-nowrap">
              {point.shortLabel}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Ruang kerja Laporan (khusus Admin) mengikuti panel bawah-tengah referensi Model A.
 */
export function ReportsWorkspace({ data }: { data: ReportPageData }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [preset, setPreset] = useState<ReportPreset>(data.preset);
  const [fromDate, setFromDate] = useState(data.fromIso);
  const [toDate, setToDate] = useState(data.toIso);
  const [dateError, setDateError] = useState<string | null>(null);
  const [rankTab, setRankTab] = useState<"sparepart" | "jasa">("sparepart");
  const [exporting, setExporting] = useState(false);

  const handlePresetChange = (next: ReportPreset) => {
    setPreset(next);
    setDateError(null);
    if (next !== "kustom") {
      router.push(`/laporan?preset=${next}`);
    }
  };

  const handleApplyRange = (event: FormEvent) => {
    event.preventDefault();
    setDateError(null);
    const fromCheck = validateField("isoDate", fromDate);
    if (!fromCheck.valid) {
      setDateError(fromCheck.message);
      return;
    }
    const toCheck = validateField("isoDate", toDate);
    if (!toCheck.valid) {
      setDateError(toCheck.message);
      return;
    }
    setPreset("kustom");
    router.push(`/laporan?preset=kustom&dari=${fromCheck.value}&sampai=${toCheck.value}`);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const qs = new URLSearchParams({
        preset: data.preset,
        dari: data.fromIso,
        sampai: data.toIso,
      });
      const response = await fetch(`/api/laporan/csv?${qs.toString()}`);
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message ?? "Ekspor gagal, coba lagi.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `laporan-servisin-${data.fromIso}-sd-${data.toIso}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Laporan CSV berhasil diunduh!", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ekspor gagal, coba lagi.", "error");
    } finally {
      setExporting(false);
    }
  };

  const activeRanking = rankTab === "sparepart" ? data.topSpareparts : data.topServices;

  return (
    <div className="mx-auto flex max-w-[1360px] flex-col gap-4 md:gap-5">
      {/* Header Laporan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Link
            href="/beranda"
            className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-teal hover:bg-teal-soft/50"
            aria-label="Kembali ke Beranda"
          >
            <ArrowLeft className="size-4.5" aria-hidden />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Laporan
              </h1>
              {data.demoData && (
                <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
                  Data demo
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              Analisis penjualan dan operasional bengkel ({data.rangeLabel}).
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          className="h-10 shrink-0 self-start whitespace-nowrap sm:self-auto"
          disabled={exporting}
          onClick={handleExportCsv}
          icon={<Download className="size-4" aria-hidden />}
        >
          {exporting ? "Menyiapkan CSV..." : "Ekspor CSV"}
        </Button>
      </div>

      {/* Bar Filter Rentang Tanggal (Model A) */}
      <Card className="p-3.5 sm:p-4">
        <form onSubmit={handleApplyRange} className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <select
              aria-label="Periode laporan"
              value={preset}
              onChange={(event) => handlePresetChange(event.target.value as ReportPreset)}
              className="h-10 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink outline-none focus:border-teal"
            >
              {PRESET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex h-10 items-center gap-1.5 rounded-control border border-border bg-canvas/60 px-2.5 text-xs text-muted focus-within:border-teal focus-within:bg-surface">
                <Calendar className="size-3.5 shrink-0" aria-hidden />
                <input
                  aria-label="Tanggal mulai"
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="bg-transparent text-xs font-semibold text-ink outline-none"
                />
              </label>
              <span className="text-xs font-semibold text-muted">–</span>
              <label className="flex h-10 items-center gap-1.5 rounded-control border border-border bg-canvas/60 px-2.5 text-xs text-muted focus-within:border-teal focus-within:bg-surface">
                <Calendar className="size-3.5 shrink-0" aria-hidden />
                <input
                  aria-label="Tanggal akhir"
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  className="bg-transparent text-xs font-semibold text-ink outline-none"
                />
              </label>
              <Button type="submit" variant="secondary" size="sm" className="h-10">
                Terapkan
              </Button>
            </div>
          </div>

          {dateError && (
            <p role="alert" className="text-xs font-semibold text-danger-strong">
              {dateError}
            </p>
          )}
        </form>
      </Card>

      {/* 4 Kartu KPI (Model A) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-t-2 border-t-success/75 p-4 hover:shadow-[var(--shadow-card-hover)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted">Omzet</p>
              <p className="tabular mt-1 font-heading text-xl font-extrabold tracking-tight text-ink">
                {formatRupiah(data.metrics.totalRevenue)}
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-success-soft text-success-strong">
              <Wallet className="size-4.5" aria-hidden />
            </span>
          </div>
          {data.metrics.revenueDeltaPercent !== null && (
            <p
              className={cx(
                "mt-2 inline-flex items-center gap-1 text-xs font-bold",
                data.metrics.revenueDeltaPercent >= 0 ? "text-success-strong" : "text-danger-strong",
              )}
            >
              {data.metrics.revenueDeltaPercent >= 0 ? (
                <TrendingUp className="size-3.5" aria-hidden />
              ) : (
                <TrendingDown className="size-3.5" aria-hidden />
              )}
              {data.metrics.revenueDeltaPercent >= 0 ? "+" : ""}
              {data.metrics.revenueDeltaPercent.toString().replace(".", ",")}% dari periode lalu
            </p>
          )}
        </Card>

        <Card className="border-t-2 border-t-teal/75 p-4 hover:shadow-[var(--shadow-card-hover)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted">Transaksi</p>
              <p className="tabular mt-1 font-heading text-xl font-extrabold tracking-tight text-ink">
                {data.metrics.transactionCount}
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-teal-soft text-teal-strong">
              <Receipt className="size-4.5" aria-hidden />
            </span>
          </div>
          {data.metrics.transactionDeltaCount !== null && (
            <p
              className={cx(
                "mt-2 text-xs font-bold",
                data.metrics.transactionDeltaCount >= 0 ? "text-success-strong" : "text-danger-strong",
              )}
            >
              {data.metrics.transactionDeltaCount >= 0 ? `+${data.metrics.transactionDeltaCount}` : data.metrics.transactionDeltaCount}{" "}
              transaksi vs periode lalu
            </p>
          )}
        </Card>

        <Card className="border-t-2 border-t-cta-orange/75 p-4 hover:shadow-[var(--shadow-card-hover)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted">Rata-rata / Transaksi</p>
              <p className="tabular mt-1 font-heading text-xl font-extrabold tracking-tight text-ink">
                {formatRupiah(data.metrics.averageTransaction)}
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-orange-soft text-orange-strong">
              <TrendingUp className="size-4.5" aria-hidden />
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">Nilai rata-rata per nota lunas</p>
        </Card>

        <Card className="border-t-2 border-t-info/75 p-4 hover:shadow-[var(--shadow-card-hover)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted">Mobil Diservis</p>
              <p className="tabular mt-1 font-heading text-xl font-extrabold tracking-tight text-ink">
                {data.metrics.servicedCarsCount} unit
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-info-soft text-info-strong">
              <Car className="size-4.5" aria-hidden />
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">Work Order selesai & lunas</p>
        </Card>
      </div>

      {/* 2 Kolom Bawah: Grafik Omzet & Peringkat Terlaris (Model A) */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-extrabold text-ink">Grafik Omzet</h2>
            <span className="text-xs font-semibold text-muted">{data.dailySeries.length} hari</span>
          </div>
          <RevenueAreaChart series={data.dailySeries} />
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-extrabold text-ink">Peringkat Terlaris</h2>
              <p className="text-[11px] text-muted">Diurutkan memakai Bubble Sort manual</p>
            </div>
            <div className="inline-flex rounded-control border border-border bg-canvas p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setRankTab("sparepart")}
                className={cx(
                  "rounded-[8px] px-3 py-1.5 transition-colors",
                  rankTab === "sparepart" ? "bg-cta-orange text-white" : "text-muted hover:text-ink",
                )}
              >
                Sparepart
              </button>
              <button
                type="button"
                onClick={() => setRankTab("jasa")}
                className={cx(
                  "rounded-[8px] px-3 py-1.5 transition-colors",
                  rankTab === "jasa" ? "bg-cta-orange text-white" : "text-muted hover:text-ink",
                )}
              >
                Jasa
              </button>
            </div>
          </div>

          {activeRanking.length === 0 ? (
            <p className="rounded-control border border-dashed border-border bg-canvas/50 px-4 py-8 text-center text-xs text-muted">
              Belum ada penjualan {rankTab} pada periode ini.
            </p>
          ) : (
            <ol className="divide-y divide-border/75">
              {activeRanking.map((item, idx) => (
                <li key={item.name} className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cx(
                        "grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold",
                        idx === 0
                          ? "bg-[#fef0d4] text-[#9b5b06]"
                          : idx === 1
                            ? "bg-[#eceff1] text-[#455a64]"
                            : idx === 2
                              ? "bg-[#f9e7dc] text-[#8d431d]"
                              : "bg-canvas text-muted",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">{item.name}</p>
                      <p className="tabular text-[11px] text-muted">{formatRupiah(item.revenue)}</p>
                    </div>
                  </div>
                  <span className="tabular shrink-0 rounded-full bg-teal-soft px-2.5 py-0.5 text-xs font-extrabold text-teal-strong">
                    {item.quantity} {rankTab === "sparepart" ? "pcs" : "kali"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
