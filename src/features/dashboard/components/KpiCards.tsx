import { Banknote, Car, ChevronRight, ClipboardCheck, ClipboardList, Minus, ReceiptText, Target, TrendingDown, TrendingUp, Wallet } from "lucide-react";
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

/**
 * Kotak ikon bulat hijau muda (gaya kartu referensi Model A).
 */
function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success-soft text-success-strong md:size-10 [&>svg]:size-4 md:[&>svg]:size-5">{children}</span>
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
      {trend.label}
    </p>
  );
}

type KpiCardProps = {
  label: string;
  icon: ReactNode;
  value: ReactNode;
  /** Satuan setelah angka, mis. "mobil", "WO". */
  unit?: string;
  /** Keterangan kecil di bawah angka (arti angka / periode). */
  caption?: ReactNode;
  /** Bila diisi, seluruh kartu menjadi tautan. */
  href?: string;
  children?: ReactNode;
};

/**
 * Kartu KPI standar: label + ikon di atas, angka besar + satuan, keterangan.
 * Semua kartu KPI memakai ukuran yang sama supaya rapi saat dijajarkan.
 */
function KpiCard({ label, icon, value, unit, caption, href, children }: KpiCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <h2 className="pt-0.5 text-[13px] leading-snug font-semibold text-muted md:text-sm">{label}</h2>
        <IconTile>{icon}</IconTile>
      </div>
      <p className="mt-2 font-heading text-[26px] leading-none font-extrabold tracking-tight text-ink lg:text-[28px]">
        {value}
        {unit && <span className="ml-1.5 text-base font-bold text-muted">{unit}</span>}
      </p>
      {caption && <div className="mt-2 text-xs leading-snug text-muted">{caption}</div>}
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="group block rounded-card border border-border/70 bg-surface p-4 shadow-card transition-colors hover:border-teal md:p-5">
        {body}
        <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-teal-strong group-hover:underline">
          Buka Kasir <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </Link>
    );
  }
  return <Card as="div">{body}</Card>;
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
 * Kartu Omzet (khusus Admin): kartu terbesar, berisi nominal, perbandingan
 * dengan hari sebelumnya, dan grafik garis 7 hari.
 */
function RevenueCard({ data, isToday }: KpiProps) {
  const points = toSparkPoints(data.revenueSeries);
  return (
    <Card as="div" className="col-span-2 flex flex-col lg:row-span-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="pt-0.5 text-sm font-semibold text-muted">{isToday ? "Omzet Hari Ini" : "Omzet"}</h2>
        <IconTile>
          <Banknote />
        </IconTile>
      </div>
      <p className="mt-2 font-heading text-[32px] leading-none font-extrabold tracking-tight text-ink lg:text-[40px]">{formatRupiah(data.selected.revenue)}</p>
      <div className="mt-2.5">
        <TrendText trend={compareWithPrevious(data.selected.revenue, data.previous.revenue, isToday ? "kemarin" : "hari sebelumnya")} />
      </div>
      <div className="mt-4 flex min-h-20 flex-1 flex-col">
        <RevenueSparkline points={points} className="min-h-16 flex-1" />
        <div className="mt-1.5 flex justify-between text-[11px] text-muted" aria-hidden>
          <span>{points[0]?.dateLabel}</span>
          <span>7 hari terakhir</span>
          <span className="font-semibold text-ink">{points[points.length - 1]?.dateLabel}</span>
        </div>
      </div>
    </Card>
  );
}

/**
 * Kartu Target Harian (khusus Admin): persentase capaian + bar progres.
 */
function TargetCard({ data }: { data: DashboardData }) {
  const progress = targetProgress(data.selected.revenue, data.dailyRevenueTarget);
  const hasTarget = data.dailyRevenueTarget > 0;
  return (
    <KpiCard
      label="Target Harian"
      icon={<Target />}
      value={hasTarget ? `${progress}%` : "–"}
      caption={hasTarget ? `dari ${formatRupiah(data.dailyRevenueTarget)}` : "Target belum diatur di Pengaturan"}
    >
      {hasTarget && (
        <span
          className="mt-3 block h-2 rounded-full bg-neutral-soft"
          role="progressbar"
          aria-label="Capaian target harian"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span className="block h-full rounded-full bg-success" style={{ width: `${progress}%` }} />
        </span>
      )}
    </KpiCard>
  );
}

/**
 * Kartu "Mobil di Bengkel": jumlah KENDARAAN berbeda, kondisi saat ini.
 */
function VehiclesCard({ data }: { data: DashboardData }) {
  return <KpiCard label="Mobil di Bengkel" icon={<Car />} value={data.vehiclesInWorkshop} unit="mobil" caption="Saat ini, belum lunas" />;
}

/**
 * Kartu "Transaksi Hari Ini": jumlah transaksi lunas (servis + jual langsung).
 */
function TransactionsCard({ data, isToday }: KpiProps) {
  return (
    <KpiCard
      label={isToday ? "Transaksi Hari Ini" : "Transaksi"}
      icon={<ReceiptText />}
      value={data.selected.transactionCount}
      unit="transaksi"
      caption={<TrendText trend={compareWithPrevious(data.selected.transactionCount, data.previous.transactionCount, isToday ? "kemarin" : "hari sebelumnya")} />}
    />
  );
}

/**
 * KPI Admin: Omzet (besar), Target Harian, Mobil di Bengkel, WO Aktif,
 * Transaksi. Desktop/tablet lebar: Omzet di kiri, 4 kartu 2×2 di kanan.
 */
export function AdminKpis({ data, isToday }: KpiProps) {
  return (
    <section aria-label="Ringkasan angka" className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:gap-6">
      <RevenueCard data={data} isToday={isToday} />
      <TargetCard data={data} />
      <VehiclesCard data={data} />
      <KpiCard label="WO Aktif" icon={<ClipboardList />} value={data.activeWorkOrders} unit="WO" caption="Antre, Tunggu ACC, Dikerjakan" />
      <TransactionsCard data={data} isToday={isToday} />
    </section>
  );
}

/**
 * KPI Kasir (tanpa angka keuangan, PRD 1.3): Transaksi, WO Siap Dibayar,
 * Mobil di Bengkel, Selesai Hari Ini.
 */
export function CashierKpis({ data, isToday }: KpiProps) {
  return (
    <section aria-label="Ringkasan angka" className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:gap-6">
      <TransactionsCard data={data} isToday={isToday} />
      <KpiCard label="WO Siap Dibayar" icon={<Wallet />} value={data.readyToPayWorkOrders} unit="WO" caption="Selesai, belum dibayar" href="/kasir" />
      <VehiclesCard data={data} />
      <KpiCard
        label={isToday ? "Selesai Hari Ini" : "Selesai"}
        icon={<ClipboardCheck />}
        value={data.finishedWorkOrders}
        unit="WO"
        caption="Selesai dikerjakan pada tanggal ini"
      />
    </section>
  );
}
