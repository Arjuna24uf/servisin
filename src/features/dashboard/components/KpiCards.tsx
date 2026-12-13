import { Banknote, Car, ChevronRight, ClipboardCheck, Minus, ReceiptText, TrendingDown, TrendingUp, Wallet } from "lucide-react";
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

type KpiProps = { data: DashboardData; isToday: boolean };

type IconTone = "teal" | "orange" | "success" | "mint";

const ICON_TONE_CLASSES: Record<IconTone, string> = {
  teal: "bg-teal-soft text-teal-strong",
  orange: "bg-orange-soft text-orange-strong",
  success: "bg-success-soft text-success-strong",
  mint: "bg-[#e6f6ee] text-[#158454]",
};

/**
 * Kotak ikon membulat khas Model A untuk setiap kartu KPI.
 */
function IconTile({ children, tone = "mint" }: { children: ReactNode; tone?: IconTone }) {
  return (
    <span
      className={cx(
        "grid size-10 shrink-0 place-items-center rounded-[12px] ring-1 ring-inset ring-black/[0.04] sm:size-11 [&>svg]:size-5",
        ICON_TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * Perbandingan dengan hari sebelumnya: ikon arah + teks (bukan warna saja).
 */
function TrendText({ trend }: { trend: StatTrend }) {
  const Icon = trend.direction === "up" ? TrendingUp : trend.direction === "down" ? TrendingDown : Minus;
  const tone = trend.direction === "up" ? "text-success-strong" : trend.direction === "down" ? "text-danger-strong" : "text-muted";
  return (
    <p className={cx("flex items-center gap-1 text-xs font-semibold", tone)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{trend.label}</span>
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

type CompactKpiProps = {
  label: string;
  icon: ReactNode;
  tone?: IconTone;
  value: ReactNode;
  unit?: string;
  caption?: ReactNode;
  href?: string;
};

/**
 * Kartu KPI horizontal bergaya Model A: ikon lembut di kiri, label & angka
 * besar rapi di kanan (di layar HP sangat sempit tetap nyaman dan sejajar).
 */
function CompactKpiCard({ label, icon, tone = "teal", value, unit, caption, href }: CompactKpiProps) {
  const content = (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-2 sm:flex sm:items-center sm:gap-3.5">
      <div className="col-start-2 row-start-1 sm:order-1">
        <IconTile tone={tone}>{icon}</IconTile>
      </div>
      <div className="contents sm:order-2 sm:block sm:min-w-0 sm:flex-1">
        <h2 className="col-start-1 row-start-1 self-center text-[13px] leading-snug font-semibold text-muted">{label}</h2>
        <div className="col-span-2 row-start-2">
          <p className="tabular font-heading text-[22px] leading-none font-extrabold tracking-tight text-ink sm:mt-1 sm:text-[26px]">
            {value}
            {unit && <span className="ml-1 text-sm font-bold text-ink/80 sm:text-base">{unit}</span>}
          </p>
          {caption && <div className="mt-1.5 text-[11px] leading-snug text-muted sm:text-xs">{caption}</div>}
          {href && (
            <span className="mt-1.5 inline-flex items-center gap-0.5 text-xs font-semibold text-teal-strong group-hover:underline">
              Buka Kasir <ChevronRight className="size-3.5" aria-hidden />
            </span>
          )}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block h-full rounded-card border border-border/80 bg-surface/95 p-3.5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-teal/60 hover:shadow-[var(--shadow-card-hover)] sm:p-4"
      >
        {content}
      </Link>
    );
  }

  return (
    <Card as="div" className="h-full p-3.5 hover:border-teal/35 hover:shadow-[var(--shadow-card-hover)] sm:p-4">
      {content}
    </Card>
  );
}

/**
 * Kartu Omzet Hari Ini bergaya Model A: informasi omzet, progres target harian,
 * & tren di kiri, grafik sparkline 7 hari menyatu rapi di kanan.
 */
function RevenueHeroCard({ data, isToday }: KpiProps) {
  const points = toSparkPoints(data.revenueSeries);
  const progress = targetProgress(data.selected.revenue, data.dailyRevenueTarget);
  const hasTarget = data.dailyRevenueTarget > 0;
  const clampedProgress = Math.min(100, Math.max(0, progress));

  return (
    <Card
      as="div"
      className="col-span-2 flex flex-col justify-between gap-3 bg-linear-to-br from-surface via-surface to-[#eef9f5]/70 p-4 hover:border-teal/40 hover:shadow-[var(--shadow-card-hover)] sm:flex-row sm:items-center sm:gap-4 lg:col-span-6 lg:px-5 lg:py-4"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <IconTile tone="mint">
          <Banknote />
        </IconTile>
        <div className="min-w-0 flex-1">
          <h2 className="text-[13px] leading-snug font-semibold text-muted">{isToday ? "Omzet Hari Ini" : "Omzet"}</h2>
          <p className="tabular mt-1 font-heading text-[26px] leading-none font-extrabold tracking-tight text-ink sm:text-[28px] xl:text-[32px]">
            {formatRupiah(data.selected.revenue)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <TrendText trend={compareWithPrevious(data.selected.revenue, data.previous.revenue, isToday ? "kemarin" : "hari sebelumnya")} />
            {hasTarget && (
              <span className="tabular rounded-full bg-teal-soft px-2 py-0.5 text-[11px] font-bold text-teal-strong">
                Target {progress}%
              </span>
            )}
          </div>
          {hasTarget && (
            <div className="mt-2 max-w-[230px]" aria-label={`Progres target omzet harian ${progress}%`}>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-teal-soft/90">
                <div
                  className="h-full rounded-full bg-linear-to-r from-teal to-[#18a875] transition-all duration-500"
                  style={{ width: `${clampedProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-full shrink-0 sm:w-[164px] xl:w-[196px]">
        <RevenueSparkline points={points} className="h-[62px] w-full sm:h-[72px]" />
      </div>
    </Card>
  );
}

/**
 * KPI Admin bergaya persis referensi Model A: 3 kartu sejajar dalam 1 baris
 * (Omzet Hari Ini + Sparkline, Mobil di Bengkel, Selesai Hari Ini).
 */
export function AdminKpis({ data, isToday }: KpiProps) {
  return (
    <section aria-label="Ringkasan angka" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
      <RevenueHeroCard data={data} isToday={isToday} />
      <div className="col-span-1 lg:col-span-3">
        <CompactKpiCard
          label="Mobil di Bengkel"
          icon={<Car />}
          tone="teal"
          value={data.vehiclesInWorkshop}
          unit="unit"
          caption={`${data.activeWorkOrders} WO aktif saat ini`}
        />
      </div>
      <div className="col-span-1 lg:col-span-3">
        <CompactKpiCard
          label={isToday ? "Selesai Hari Ini" : "Selesai"}
          icon={<ClipboardCheck />}
          tone="mint"
          value={data.finishedWorkOrders}
          unit="unit"
          caption={`${data.selected.transactionCount} transaksi lunas`}
        />
      </div>
    </section>
  );
}

/**
 * KPI Kasir (tanpa angka keuangan, PRD 1.3): Transaksi Hari Ini, WO Siap
 * Dibayar, Mobil di Bengkel, Selesai Hari Ini — tetap 1 baris ramping Model A.
 */
export function CashierKpis({ data, isToday }: KpiProps) {
  return (
    <section aria-label="Ringkasan angka" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <CompactKpiCard
        label={isToday ? "Transaksi Hari Ini" : "Transaksi"}
        icon={<ReceiptText />}
        tone="mint"
        value={data.selected.transactionCount}
        unit="transaksi"
        caption={<TrendText trend={compareWithPrevious(data.selected.transactionCount, data.previous.transactionCount, isToday ? "kemarin" : "hari sebelumnya")} />}
      />
      <CompactKpiCard
        label="WO Siap Dibayar"
        icon={<Wallet />}
        tone="orange"
        value={data.readyToPayWorkOrders}
        unit="WO"
        caption="Selesai, belum bayar"
        href="/kasir"
      />
      <CompactKpiCard
        label="Mobil di Bengkel"
        icon={<Car />}
        tone="teal"
        value={data.vehiclesInWorkshop}
        unit="unit"
        caption="Saat ini, belum lunas"
      />
      <CompactKpiCard
        label={isToday ? "Selesai Hari Ini" : "Selesai"}
        icon={<ClipboardCheck />}
        tone="success"
        value={data.finishedWorkOrders}
        unit="unit"
        caption="Selesai dikerjakan"
      />
    </section>
  );
}
