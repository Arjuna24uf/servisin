import { ArrowUpDown, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { CustomerList } from "@/features/customers/components/CustomerList";
import { CustomerActionsBar } from "@/features/customers/components/CustomerModals";
import { ListSearch, ListTabs, ListSortMenu, orderLabel } from "@/features/customers/components/ListControls";
import { VehicleList } from "@/features/customers/components/VehicleList";
import { listHref, parseListParams, SORT_LABEL, sortKeysFor, type ListParams } from "@/features/customers/listParams";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getCustomerList, getCustomerOptions, getVehicleList, type ListResult } from "@/server/queries/customers";

export const metadata: Metadata = { title: "Pelanggan & Kendaraan — SERVISIN" };

/**
 * Keterangan di bawah daftar: rentang baris, urutan aktif (bubble sort), dan
 * navigasi halaman.
 */
function ListFooter({ params, result, noun }: { params: ListParams; result: ListResult<unknown>; noun: string }) {
  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1 text-sm">
        <p className="text-ink">
          Menampilkan{" "}
          <strong className="tabular-nums">
            {result.from}–{result.to}
          </strong>{" "}
          dari <strong className="tabular-nums">{result.total}</strong> {noun}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <ArrowUpDown className="size-3.5 shrink-0" aria-hidden />
          Urut {SORT_LABEL[params.sort].toLowerCase()} {orderLabel(params.sort, params.order)} · diurutkan dengan Bubble Sort
        </p>
      </div>
      <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(page) => listHref(params, { page })} />
    </div>
  );
}

/**
 * Tampilan saat pencarian tidak menemukan apa pun.
 */
function NoResults({ params }: { params: ListParams }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <SearchX className="size-10 text-placeholder" aria-hidden />
      <h2 className="font-heading text-lg font-bold text-ink">Tidak ada yang cocok dengan &ldquo;{params.query}&rdquo;</h2>
      <p className="max-w-sm text-sm text-muted">
        {params.tab === "pelanggan" ? "Coba cek ejaan nama, No HP, atau plat." : "Coba cek plat, merek, atau nama pemilik."}
      </p>
      <Link href={listHref(params, { query: "" })} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-teal-strong hover:underline">
        Hapus pencarian
      </Link>
    </div>
  );
}

/**
 * Halaman Pelanggan & Kendaraan (PRD 4.3): dua tab, pencarian, urut dengan
 * bubble sort, dan nomor halaman. Semua role boleh membuka; dicek di server.
 */
export default async function CustomersPage({ searchParams }: PageProps<"/pelanggan">) {
  await requireRole(...rolesForPath("/pelanggan"));
  const resolvedSearchParams = await searchParams;
  const params = parseListParams(resolvedSearchParams);
  const autoOpenVehicle = resolvedSearchParams.aksi === "mobil-masuk";
  const isCustomerTab = params.tab === "pelanggan";
  const [customers, vehicles, customerOptions] = await Promise.all([
    isCustomerTab ? getCustomerList(params) : Promise.resolve(null),
    isCustomerTab ? Promise.resolve(null) : getVehicleList(params),
    getCustomerOptions(),
  ]);
  const result: ListResult<unknown> = customers ?? vehicles!;
  const noun = isCustomerTab ? "pelanggan" : "kendaraan";
  const hasAnyData = isCustomerTab ? result.counts.customers > 0 : result.counts.vehicles > 0;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-ink md:text-[28px]">Pelanggan & Kendaraan</h1>
            {result.isDemo && <span className="rounded-full bg-orange-soft px-2.5 py-0.5 text-xs font-semibold text-orange-strong">Data demo</span>}
          </div>
          <p className="mt-1 text-sm text-muted">Kelola data pelanggan dan kendaraan yang servis di bengkel.</p>
        </div>
        <CustomerActionsBar customers={customerOptions} autoOpenVehicle={autoOpenVehicle} />
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ListTabs params={params} counts={result.counts} />
            {hasAnyData && <ListSearch params={params} />}
          </div>

          {!hasAnyData ? (
            <EmptyState
              illustration="empty-customers"
              title={isCustomerTab ? "Belum ada pelanggan" : "Belum ada kendaraan"}
              description="Data muncul di sini setelah mobil pertama dicatat lewat Mobil Masuk."
            />
          ) : result.total === 0 ? (
            <NoResults params={params} />
          ) : (
            <>
              <ListSortMenu params={params} keys={sortKeysFor(params.tab)} />
              <div className="lg:mt-1">
                {customers && <CustomerList rows={customers.items} params={params} />}
                {vehicles && <VehicleList rows={vehicles.items} params={params} />}
              </div>
            </>
          )}
        </div>
        {hasAnyData && result.total > 0 && <ListFooter params={params} result={result} noun={noun} />}
      </Card>
    </div>
  );
}
