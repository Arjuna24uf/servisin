import { Banknote, Car, ChevronRight, ClipboardCheck, Minus, ReceiptText, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { StatTrend } from "@/components/ui/StatCard";
import { formatShortDate, formatShortWeekday } from "@/domain/dates";
import { formatRupiah } from "@/domain/money";
import { cx } from "@/lib/cx";
import type { DashboardData } from "@/server/queries/dashboard";
import { compareWithPrevious, targetProgress } from "../trend";
import { RevenueSparkline, type SparkPoint } from "./RevenueSparkline";

/**
 * Kotak ikon bulat hijau muda di kiri angka (gaya kartu referensi).
 */
function IconTile({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("grid size-11 shrink-0 place-items-center rounded-full bg-success-soft text-success-strong [&>svg]:size-5", className)}>{children}</span>;
}

/**
 * Perbandingan dengan hari sebelumnya: ikon arah + teks (bukan warna saja).
 */
function TrendText({ trend }: { trend: StatTrend }) {
  const Icon = trend.direction === "up" ? TrendingUp : trend.direction === "down" ? TrendingDown : Minus;
  const tone = trend.direction === "up" ? "text-success-strong" : trend.direction === "down" ? "text-danger-strong" : "text-muted";
  return (
    <p className={cx("mt-1 flex items-center gap-1 text-xs font-semibold", tone)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {trend.label}
    </p>
  );
}

/**
 * Ubah deret omzet 7 hari menjadi titik grafik yang sudah diformat.
 */
function toSparkPoints(series: DashboardData["revenueSeries"]): SparkPoint[] {
  return series.map((point) => ({
    key: point.isoDate,
    dateLabel: `${formatShortWeekday(point.date)}, ${formatShortDate(point.date)}`,
    valueLabel: formatRupiah(point.revenue),
    value: point.revenue,
  }));
}

/**
 * Kartu Omzet (khusus Admin): nominal, perbandingan kemarin, grafik garis
 * 7 hari, lalu baris kecil berisi jumlah transaksi dan capaian target.
 */
export function RevenueCard({ data, isToday }: { data: DashboardData; isToday: boolean }) {
  const previousLabel = isToday ? "kemarin" : "hari sebelumnya";
  const progress = targetProgress(data.selected.revenue, data.dailyRevenueTarget);

  return (
    <Card className="flex flex-col">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 sm:grid-cols-[auto_minmax(0,1fr)_minmax(88px,150px)]">
        <IconTile>
          <Banknote />
        </IconTile>
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-muted">{isToday ? "Omzet Hari Ini" : "Omzet"}</h2>
          <p className="mt-0.5 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">{formatRupiah(data.selected.revenue)}</p>
          <TrendText trend={compareWithPrevious(data.selected.revenue, data.previous.revenue, previousLabel)} />
        </div>
        <RevenueSparkline points={toSparkPoints(data.revenueSeries)} className="col-span-2 mt-4 h-12 sm:col-span-1 sm:mt-0 sm:h-14" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <ReceiptText className="size-3.5" aria-hidden />
          <span className="font-semibold text-ink">{data.selected.transactionCount}</span> transaksi
        </span>
        {data.dailyRevenueTarget > 0 && (
          <span className="flex min-w-48 flex-1 items-center gap-2">
            <span className="whitespace-nowrap">
              Target {formatRupiah(data.dailyRevenueTarget)} · <span className="font-semibold text-ink">{progress}%</span>
            </span>
            <span
              className="h-1.5 flex-1 rounded-full bg-neutral-soft"
              role="progressbar"
              aria-label="Capaian target harian"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span className="block h-full rounded-full bg-success" style={{ width: `${progress}%` }} />
            </span>
          </span>
        )}
      </div>
    </Card>
  );
}

/**
 * Kartu pengganti Omzet untuk Kasir: jumlah transaksi (tanpa nominal, PRD 1.3)
 * dan pintasan ke WO yang sudah selesai tapi belum dibayar.
 */
export function TransactionCountCard({ data, isToday }: { data: DashboardData; isToday: boolean }) {
  const previousLabel = isToday ? "kemarin" : "hari sebelumnya";
  const readyToPay = data.statusCounts.SELESAI;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <IconTile>
          <ReceiptText />
        </IconTile>
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-muted">{isToday ? "Transaksi Hari Ini" : "Transaksi"}</h2>
          <p className="mt-0.5 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
            {data.selected.transactionCount} <span className="text-lg font-bold">transaksi</span>
          </p>
          <TrendText trend={compareWithPrevious(data.selected.transactionCount, data.previous.transactionCount, previousLabel)} />
        </div>
      </div>
      <Link
        href="/kasir"
        className="group flex w-full items-center gap-3 rounded-control border border-border bg-canvas px-4 py-3 transition-colors hover:border-teal hover:bg-teal-soft sm:w-auto"
      >
        <span className="font-heading text-2xl font-extrabold text-success-strong">{readyToPay}</span>
        <span className="flex-1 text-sm leading-tight">
          <span className="block font-semibold text-ink">WO siap dibayar</span>
          <span className="block text-xs text-muted">Proses di Kasir</span>
        </span>
        <ChevronRight className="size-4 text-teal-strong transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </Card>
  );
}

/**
 * Satu angka di kartu gabungan "Mobil di Bengkel | Selesai Hari Ini".
 */
function UnitStat({ icon, label, value, caption }: { icon: ReactNode; label: string; value: number; caption: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-4 first:pl-0 last:pr-0 sm:flex-row sm:items-center sm:gap-3.5 sm:px-5">
      <IconTile>{icon}</IconTile>
      <div className="min-w-0">
        <h2 className="text-xs leading-tight font-semibold text-muted">{label}</h2>
        <p className="mt-0.5 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
          {value} <span className="text-lg font-bold">unit</span>
        </p>
        <p className="text-xs text-muted">{caption}</p>
      </div>
    </div>
  );
}

/**
 * Kartu gabungan berisi jumlah mobil di bengkel dan WO selesai hari itu.
 */
export function WorkshopUnitsCard({ data, isToday }: { data: DashboardData; isToday: boolean }) {
  return (
    <Card className="flex items-center divide-x divide-border">
      <UnitStat icon={<Car />} label="Mobil di Bengkel" value={data.carsInWorkshop} caption={`${data.activeWorkOrders} WO aktif`} />
      <UnitStat
        icon={<ClipboardCheck />}
        label={isToday ? "Selesai Hari Ini" : "Selesai"}
        value={data.finishedCount}
        caption={`${data.statusCounts.LUNAS} sudah lunas`}
      />
    </Card>
  );
}
