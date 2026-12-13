import { Plus, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMediumDate, parseWibDate, toIsoDateWib } from "@/domain/dates";
import { DateSelector } from "@/features/dashboard/DateSelector";
import { ActiveServices } from "@/features/dashboard/components/ActiveServices";
import { LowStockList, TopSparepartsList } from "@/features/dashboard/components/InventoryLists";
import { StatusSummary } from "@/features/dashboard/components/StatusSummary";
import { RevenueCard, TransactionCountCard, WorkshopUnitsCard } from "@/features/dashboard/components/SummaryCards";
import { requireUser } from "@/server/auth/dal";
import { getDashboardData } from "@/server/queries/dashboard";

export const metadata: Metadata = { title: "Beranda — SERVISIN" };

/**
 * Tentukan tanggal yang dilihat dari `?tanggal=`. Tanggal salah format atau
 * di masa depan diganti hari ini.
 */
function resolveSelectedDate(param: string | string[] | undefined, now: Date): Date {
  const parsed = typeof param === "string" ? parseWibDate(param) : null;
  return parsed && toIsoDateWib(parsed) <= toIsoDateWib(now) ? parsed : now;
}

/**
 * Dua tombol besar di bawah Beranda: catat mobil masuk & buka kasir.
 */
function MainActions() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5">
      <Link href="/pelanggan" className={buttonClasses("primary", "lg", "h-12 text-sm sm:h-14 sm:text-base")}>
        <Plus className="size-5" strokeWidth={2.5} aria-hidden /> Mobil Masuk
      </Link>
      <Link href="/kasir" className={buttonClasses("secondary", "lg", "h-12 border-2 text-sm sm:h-14 sm:text-base")}>
        <Wallet className="size-5" aria-hidden /> Buka Kasir
      </Link>
    </div>
  );
}

/**
 * Halaman Beranda (dashboard), tata letaknya mengikuti referensi UI.
 * Admin melihat omzet; Kasir hanya angka operasional (PRD 1.3).
 */
export default async function DashboardPage({ searchParams }: PageProps<"/beranda">) {
  const user = await requireUser();
  const now = new Date();
  const { tanggal } = await searchParams;
  const selectedDate = resolveSelectedDate(tanggal, now);
  const isToday = toIsoDateWib(selectedDate) === toIsoDateWib(now);
  const data = await getDashboardData(selectedDate);
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 lg:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">Selamat Datang, {user.name.split(" ")[0]}</h1>
            {data.isDemo && <span className="rounded-full bg-orange-soft px-2.5 py-0.5 text-xs font-semibold text-orange-strong">Data demo</span>}
          </div>
          <p className="mt-1 text-sm text-muted">Pantau operasional bengkel hari ini.</p>
        </div>
        <div className="self-start">
          <DateSelector value={toIsoDateWib(selectedDate)} max={toIsoDateWib(now)} label={formatMediumDate(selectedDate)} />
        </div>
      </div>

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
        <>
          <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            {isAdmin ? <RevenueCard data={data} isToday={isToday} /> : <TransactionCountCard data={data} isToday={isToday} />}
            <WorkshopUnitsCard data={data} isToday={isToday} />
          </div>
          <StatusSummary counts={data.statusCounts} />
          <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
            <TopSparepartsList data={data} />
            <LowStockList items={data.lowStock} />
          </div>
          <MainActions />
          <ActiveServices services={data.currentServices} now={now} />
        </>
      )}
    </div>
  );
}
