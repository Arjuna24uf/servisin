import { Banknote, Car, CircleCheck, ClipboardList, Clock, Hourglass, Plus, ReceiptText, Target, TriangleAlert, Trophy, Wallet, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AssetImage } from "@/components/AssetImage";
import { PageHeader } from "@/components/feedback/PageHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatLongDate, parseWibDate, toIsoDateWib } from "@/domain/dates";
import { formatRupiah } from "@/domain/money";
import { KANBAN_ORDER, STATUS_LABEL, type KanbanColumn } from "@/domain/work-order/status";
import { DateSelector } from "@/features/dashboard/DateSelector";
import { compareWithPrevious, targetProgress } from "@/features/dashboard/trend";
import { sparepartAssetId } from "@/features/inventory/sparepartImage";
import { requireUser } from "@/server/auth/dal";
import { getDashboardData, TOP_SPAREPART_DAYS, type CurrentService, type DashboardData } from "@/server/queries/dashboard";

export const metadata: Metadata = { title: "Beranda — SERVISIN" };

/**
 * Tentukan tanggal yang dilihat dari `?tanggal=`. Tanggal salah format atau
 * di masa depan diganti hari ini.
 */
function resolveSelectedDate(param: string | string[] | undefined, now: Date): Date {
  const parsed = typeof param === "string" ? parseWibDate(param) : null;
  return parsed && parsed.getTime() <= now.getTime() + 12 * 60 * 60 * 1000 && toIsoDateWib(parsed) <= toIsoDateWib(now) ? parsed : now;
}

/**
 * Halaman Beranda (dashboard). Admin melihat angka keuangan; Kasir hanya
 * angka operasional (PRD 1.3: kasir tidak melihat laporan finansial).
 */
export default async function DashboardPage({ searchParams }: PageProps<"/beranda">) {
  const user = await requireUser();
  const now = new Date();
  const { tanggal } = await searchParams;
  const selectedDate = resolveSelectedDate(tanggal, now);
  const isToday = toIsoDateWib(selectedDate) === toIsoDateWib(now);
  const data = await getDashboardData(selectedDate);
  const isAdmin = user.role === "ADMIN";
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Selamat Datang, ${firstName}`}
        subtitle="Pantau operasional bengkel, work order, dan transaksi hari ini."
        badge={data.isDemo ? <DemoBadge /> : undefined}
        actions={<DateSelector value={toIsoDateWib(selectedDate)} max={toIsoDateWib(now)} label={isToday ? `Hari ini, ${formatLongDate(selectedDate)}` : formatLongDate(selectedDate)} />}
      />

      <QuickActions isAdmin={isAdmin} />

      {!data.hasAnyActivity ? (
        <Card>
          <EmptyState
            illustration="empty-work-orders"
            title="Belum ada aktivitas bengkel"
            description="Omzet dan work order masih nol. Mulai dengan mencatat mobil yang datang, lalu buat work order."
            actions={
              <>
                <Link href="/pelanggan" className={buttonClasses("primary")}>
                  <Plus className="size-4" aria-hidden /> Mobil Masuk
                </Link>
                <Link href="/gudang" className={buttonClasses("secondary")}>
                  Isi data sparepart
                </Link>
              </>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <KpiGrid data={data} isAdmin={isAdmin} isToday={isToday} />
          <StatusOverview counts={data.statusCounts} />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <CurrentServices services={data.currentServices} />
            <div className="flex flex-col gap-6">
              <TopSpareparts data={data} />
              <LowStock items={data.lowStock} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Label penanda bahwa isi database adalah data demo.
 */
function DemoBadge() {
  return (
    <span className="rounded-full border border-warning bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-navy" title="Isi database berasal dari seed demo, bukan catatan bengkel asli">
      Data demo
    </span>
  );
}

/**
 * Tombol aksi cepat. Admin mendapat aksi tambahan (PRD 4.2 A).
 */
function QuickActions({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
      <Link href="/pelanggan" className={buttonClasses("primary", "lg", "col-span-2 sm:col-span-1 sm:min-w-48")}>
        <Plus className="size-5" aria-hidden /> Mobil Masuk
      </Link>
      <Link href="/kasir" className={buttonClasses("secondary", "lg", "px-3 text-sm whitespace-nowrap sm:min-w-40 sm:text-base")}>
        <Wallet className="size-5" aria-hidden /> Buka Kasir
      </Link>
      {isAdmin && (
        <>
          <Link href="/work-order" className={buttonClasses("secondary", "lg", "px-3 text-sm whitespace-nowrap sm:text-base")}>
            <ClipboardList className="size-5" aria-hidden /> Buat Work Order
          </Link>
          <Link href="/gudang" className={buttonClasses("secondary", "lg", "col-span-2 whitespace-nowrap sm:col-span-1")}>
            <Plus className="size-5" aria-hidden /> Tambah Sparepart
          </Link>
        </>
      )}
    </div>
  );
}

/**
 * Baris kartu KPI.
 */
function KpiGrid({ data, isAdmin, isToday }: { data: DashboardData; isAdmin: boolean; isToday: boolean }) {
  const previousLabel = isToday ? "kemarin" : "hari sebelumnya";
  const progress = targetProgress(data.selected.revenue, data.dailyRevenueTarget);
  const nowSuffix = isToday ? "" : " (saat ini)";

  return (
    <div className={isAdmin ? "grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4 xl:grid-cols-5" : "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"}>
      {isAdmin && (
        <>
          <StatCard
            label={isToday ? "Omzet Hari Ini" : "Omzet"}
            value={formatRupiah(data.selected.revenue)}
            icon={<Banknote />}
            tone="success"
            className="col-span-2 sm:col-span-3 xl:col-span-1"
            trend={compareWithPrevious(data.selected.revenue, data.previous.revenue, previousLabel)}
          />
          <StatCard
            label="Target Harian"
            value={data.dailyRevenueTarget > 0 ? `${progress}%` : "Belum diatur"}
            icon={<Target />}
            tone="orange"
            className="col-span-2 sm:col-span-3 xl:col-span-1"
            footer={
              data.dailyRevenueTarget > 0 && (
                <div>
                  <div className="h-2 overflow-hidden rounded-full bg-neutral-soft" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Pencapaian target harian">
                    <div className="h-full rounded-full bg-orange" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="tabular mt-1.5 text-xs text-muted">dari {formatRupiah(data.dailyRevenueTarget)}</p>
                </div>
              )
            }
          />
        </>
      )}
      <StatCard label={`Mobil di Bengkel${nowSuffix}`} value={`${data.carsInWorkshop} unit`} icon={<Car />} tone="teal" className={isAdmin ? "sm:col-span-2 xl:col-span-1" : ""} />
      <StatCard label={`WO Aktif${nowSuffix}`} value={`${data.activeWorkOrders}`} icon={<Wrench />} tone="info" className={isAdmin ? "sm:col-span-2 xl:col-span-1" : ""} />
      <StatCard
        label={isToday ? "Transaksi Hari Ini" : "Transaksi"}
        value={`${data.selected.transactionCount}`}
        icon={<ReceiptText />}
        tone="teal"
        className={isAdmin ? "col-span-2 sm:col-span-2 xl:col-span-1" : "col-span-2 sm:col-span-1"}
        trend={compareWithPrevious(data.selected.transactionCount, data.previous.transactionCount, previousLabel)}
      />
    </div>
  );
}

const STATUS_ICON: Record<KanbanColumn, { icon: ReactNode; className: string }> = {
  ANTRE: { icon: <Clock />, className: "bg-neutral-soft text-ink" },
  TUNGGU_ACC: { icon: <Hourglass />, className: "bg-orange-soft text-orange-strong" },
  DIKERJAKAN: { icon: <Wrench />, className: "bg-info-soft text-info-strong" },
  SELESAI: { icon: <CircleCheck />, className: "bg-success-soft text-success-strong" },
  LUNAS: { icon: <Banknote />, className: "bg-primary text-white" },
};

/**
 * Jumlah WO per status (5 kolom kanban).
 */
function StatusOverview({ counts }: { counts: Record<KanbanColumn, number> }) {
  return (
    <Card>
      <CardHeader
        title="Ringkasan Work Order"
        icon={<ClipboardList />}
        action={
          <Link href="/work-order" className="text-sm font-semibold whitespace-nowrap text-teal-strong hover:underline">
            Papan WO
          </Link>
        }
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {KANBAN_ORDER.map((column) => (
          <li key={column} className="flex items-center gap-3 rounded-control border border-border px-3 py-3 last:col-span-2 sm:flex-col sm:items-start sm:last:col-span-1 xl:flex-row xl:items-center">
            <span className={`grid size-10 shrink-0 place-items-center rounded-full [&>svg]:size-5 ${STATUS_ICON[column].className}`} aria-hidden>
              {STATUS_ICON[column].icon}
            </span>
            <div>
              <p className="tabular font-heading text-2xl leading-none font-extrabold text-ink">{counts[column]}</p>
              <p className="mt-1 text-xs font-medium text-muted">{column === "LUNAS" ? "Lunas (hari ini)" : STATUS_LABEL[column]}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const STEP_INDEX: Record<KanbanColumn, number> = { ANTRE: 1, TUNGGU_ACC: 2, DIKERJAKAN: 3, SELESAI: 4, LUNAS: 4 };

/**
 * Indikator tahap pengerjaan (4 tahap: Antre, ACC, Dikerjakan, Selesai).
 */
function StageProgress({ column }: { column: KanbanColumn }) {
  const step = STEP_INDEX[column];
  return (
    <div className="flex flex-col gap-1.5">
      <StatusBadge status={column} className="self-start" />
      <div className="flex gap-1" aria-label={`Tahap ${step} dari 4`}>
        {[1, 2, 3, 4].map((index) => (
          <span key={index} className={`h-1.5 w-6 rounded-full ${index <= step ? "bg-teal" : "bg-neutral-soft"}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * Daftar mobil yang sedang di bengkel. Tabel di layar lebar, kartu di HP.
 */
function CurrentServices({ services }: { services: CurrentService[] }) {
  return (
    <Card>
      <CardHeader title="Servis Berjalan" subtitle="Urut dari yang paling lama masuk" icon={<Wrench />} />
      {services.length === 0 ? (
        <EmptyState illustration="vehicle-on-lift" title="Tidak ada mobil di bengkel" description="Semua pekerjaan sudah selesai dan lunas." />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs tracking-wide text-muted uppercase">
                  <th className="py-2 pr-3 font-semibold">Plat Nomor</th>
                  <th className="py-2 pr-3 font-semibold">Kendaraan</th>
                  <th className="py-2 pr-3 font-semibold">Pekerjaan</th>
                  <th className="py-2 pr-3 font-semibold">Mekanik</th>
                  <th className="py-2 font-semibold">Progress</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id} className="border-b border-border/70 last:border-0">
                    <td className="py-3 pr-3 align-top">
                      <PlateNumber value={service.plateNumber} />
                      <p className="mt-1 font-mono text-[11px] whitespace-nowrap text-muted">{service.code}</p>
                    </td>
                    <td className="py-3 pr-3 align-top font-medium">{service.vehicle}</td>
                    <td className="max-w-56 py-3 pr-3 align-top text-muted">{service.job}</td>
                    <td className="py-3 pr-3 align-top">{service.mechanic ?? <span className="text-muted italic">Belum ditugaskan</span>}</td>
                    <td className="py-3 align-top">
                      <StageProgress column={service.column} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {services.map((service) => (
              <li key={service.id} className="rounded-control border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <PlateNumber value={service.plateNumber} />
                    <p className="mt-1.5 text-sm font-semibold">{service.vehicle}</p>
                  </div>
                  <StatusBadge status={service.column} />
                </div>
                <p className="mt-2 text-sm text-muted">{service.job}</p>
                <p className="mt-1 text-xs text-muted">Mekanik: {service.mechanic ?? "belum ditugaskan"}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

const RANK_CLASSES = ["bg-orange text-navy", "bg-neutral-soft text-ink", "bg-orange-soft text-orange-strong"];

/**
 * Peringkat sparepart terlaris (diurutkan dengan bubble sort).
 */
function TopSpareparts({ data }: { data: DashboardData }) {
  const { topSpareparts, topSparepartsSortStats: stats } = data;
  return (
    <Card>
      <CardHeader title="Sparepart Terlaris" subtitle={`${TOP_SPAREPART_DAYS} hari terakhir`} icon={<Trophy />} />
      {topSpareparts.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Belum ada sparepart terjual.</p>
      ) : (
        <>
          <ol className="flex flex-col gap-2.5">
            {topSpareparts.map((part, index) => (
              <li key={part.id} className="flex items-center gap-3">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${RANK_CLASSES[index] ?? "bg-canvas text-muted"}`}>{index + 1}</span>
                <span className="grid size-10 shrink-0 place-items-center rounded-control bg-canvas p-1">
                  <AssetImage id={sparepartAssetId(part.name, part.category)} alt="" displayWidth={32} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{part.name}</span>
                <span className="tabular text-sm font-semibold whitespace-nowrap">
                  {part.quantitySold} {part.unit}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-control bg-canvas px-3 py-2 text-xs text-muted">
            Diurutkan dengan <strong className="text-ink">Bubble Sort</strong>: {stats.comparisons} perbandingan, {stats.swaps} pertukaran, {stats.passes} putaran.
          </p>
        </>
      )}
    </Card>
  );
}

/**
 * Sparepart yang stoknya sudah di batas minimum atau di bawahnya.
 */
function LowStock({ items }: { items: DashboardData["lowStock"] }) {
  return (
    <Card>
      <CardHeader
        title="Stok Menipis"
        icon={<TriangleAlert />}
        action={
          <Link href="/gudang" className="text-sm font-semibold text-teal-strong hover:underline">
            Ke Gudang
          </Link>
        }
      />
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Semua stok aman.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-canvas p-1">
                <AssetImage id={sparepartAssetId(item.name, item.category)} alt="" displayWidth={32} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-xs text-muted">Minimum {item.minStock} {item.unit}</p>
              </div>
              <span className="rounded-full bg-danger-soft px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-danger-strong">
                Sisa {item.stock} {item.unit}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
