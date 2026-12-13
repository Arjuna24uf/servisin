import { Info, Plus, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMediumDate, parseWibDate, toIsoDateWib } from "@/domain/dates";
import { DateSelector } from "@/features/dashboard/DateSelector";
import { ActiveServices } from "@/features/dashboard/components/ActiveServices";
import { LowStockList, TopSparepartsList } from "@/features/dashboard/components/InventoryLists";
import { AdminKpis, CashierKpis } from "@/features/dashboard/components/KpiCards";
import { StatusSummary } from "@/features/dashboard/components/StatusSummary";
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
 * Dua tombol utama Beranda persis referensi Model A: "+ Mobil Masuk" (oranye)
 * & "Buka Kasir" (putih outline teal).
 * - Desktop/tablet: duduk tepat di bawah kartu Sparepart & Stok (muat 1 layar!).
 * - HP: naik ke atas KPI agar langsung terlihat & mudah dijangkau ibu jari.
 */
function MainActions() {
  return (
    <div className="order-1 grid grid-cols-2 gap-3 md:order-4 md:gap-4">
      <Link
        href="/pelanggan?aksi=mobil-masuk"
        className={buttonClasses("primary", "lg", "h-11 px-3 text-sm font-bold whitespace-nowrap md:h-[50px] md:px-5 md:text-[15px]")}
      >
        <Plus className="size-4.5 md:size-5" strokeWidth={2.6} aria-hidden /> Mobil Masuk
      </Link>
      <Link
        href="/kasir"
        className={buttonClasses("secondary", "lg", "h-11 px-3 text-sm font-bold whitespace-nowrap md:h-[50px] md:px-5 md:text-[15px]")}
      >
        <Wallet className="size-4.5 md:size-5" aria-hidden /> Buka Kasir
      </Link>
    </div>
  );
}

/**
 * Halaman Beranda (dashboard), tata letak & proporsinya diselaraskan penuh
 * dengan referensi UI Model A. Admin melihat omzet; Kasir hanya operasional.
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
    <div className="mx-auto flex max-w-[1360px] flex-col gap-3.5 md:gap-4 xl:gap-5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-[22px] leading-tight font-extrabold tracking-tight text-ink sm:text-2xl md:text-[26px]">
              Selamat Datang, {user.name.split(" ")[0]}
            </h1>
            {data.isDemo && (
              <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
                Data demo
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted">{isToday ? "Pantau operasional bengkel hari ini." : "Melihat data tanggal sebelumnya."}</p>
        </div>
        <div className="self-start sm:self-auto">
          <DateSelector value={toIsoDateWib(selectedDate)} max={toIsoDateWib(now)} label={formatMediumDate(selectedDate)} />
        </div>
      </div>

      {!isToday && (
        <p className="flex items-start gap-2 rounded-control border border-info/30 bg-info-soft px-4 py-3 text-sm text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-info-strong" aria-hidden />
          <span>
            Omzet, transaksi, WO selesai, dan WO lunas mengikuti tanggal {formatMediumDate(selectedDate)}. Angka bertanda &ldquo;saat ini&rdquo; (mobil di bengkel,
            WO aktif, servis berjalan) tetap menunjukkan kondisi sekarang.
          </span>
        </p>
      )}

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
          <div className="order-2 md:order-1">
            {isAdmin ? <AdminKpis data={data} isToday={isToday} /> : <CashierKpis data={data} isToday={isToday} />}
          </div>
          <div className="order-3 md:order-2">
            <StatusSummary counts={data.statusCounts} isToday={isToday} />
          </div>
          <div className="order-4 grid gap-3.5 md:order-3 md:grid-cols-2 md:gap-4">
            <TopSparepartsList data={data} />
            <LowStockList items={data.lowStock} />
          </div>
          <MainActions />
          <div className="order-5">
            <ActiveServices services={data.currentServices} now={now} />
          </div>
        </>
      )}
    </div>
  );
}
