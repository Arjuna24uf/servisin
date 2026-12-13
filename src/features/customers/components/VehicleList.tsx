import { CalendarClock, ChevronRight, Gauge, UserRound } from "lucide-react";
import Link from "next/link";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { formatPhoneNumber } from "@/domain/validation";
import type { VehicleRow } from "@/server/queries/customers";
import { formatOdometer } from "../format";
import type { ListParams } from "../listParams";
import { LastService } from "./LastService";
import { SortHeader } from "./ListControls";

/** Tahun · warna, mis. "2018 · Putih". */
function vehicleDetail(row: VehicleRow): string {
  return row.color ? `${row.year} · ${row.color}` : String(row.year);
}

/**
 * Tabel kendaraan untuk layar ≥ 1024px.
 */
function VehicleTable({ rows, params }: { rows: VehicleRow[]; params: ListParams }) {
  return (
    <div className="-mx-4 hidden md:-mx-5 lg:block">
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-[16%]" />
          <col className="w-[22%]" />
          <col className="w-[22%]" />
          <col className="w-[15%]" />
          <col className="w-[15%]" />
          <col className="w-[10%]" />
        </colgroup>
        <thead>
          <tr className="border-y border-border bg-canvas text-xs text-muted">
            <SortHeader params={params} sortKey="plat" label="Plat Nomor" className="pr-3 pl-5" />
            <SortHeader params={params} sortKey="kendaraan" label="Kendaraan" className="pr-3" />
            <SortHeader params={params} sortKey="pemilik" label="Pemilik" className="pr-3" />
            <SortHeader params={params} sortKey="km" label="KM Terakhir" className="pr-6 text-right" align="right" />
            <SortHeader params={params} sortKey="servis" label="Servis Terakhir" className="pr-3" />
            <th scope="col" className="py-1 pr-5 text-right font-semibold">
              Detail
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="h-16 border-b border-border/70 transition-colors last:border-0 hover:bg-canvas/60">
              <td className="py-3 pr-3 pl-5 align-middle">
                <Link href={`/pelanggan/kendaraan/${row.id}`} className="inline-block rounded-[6px] hover:opacity-85">
                  <PlateNumber value={row.plateNumber} />
                </Link>
              </td>
              <td className="py-3 pr-3 align-middle">
                <Link href={`/pelanggan/kendaraan/${row.id}`} className="group block">
                  <p className="font-semibold break-words text-ink group-hover:text-teal-strong group-hover:underline">
                    {row.brand} {row.model}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{vehicleDetail(row)}</p>
                </Link>
              </td>
              <td className="py-3 pr-3 align-middle">
                <p className="break-words text-ink">{row.ownerName}</p>
                <p className="mt-0.5 text-xs text-muted">{formatPhoneNumber(row.ownerPhone)}</p>
              </td>
              <td className="py-3 pr-6 text-right align-middle whitespace-nowrap text-ink tabular-nums">{formatOdometer(row.lastOdometer)}</td>
              <td className="py-3 pr-3 align-middle text-ink">
                <LastService date={row.lastServiceAt} />
              </td>
              <td className="py-3 pr-5 text-right align-middle">
                <Link
                  href={`/pelanggan/kendaraan/${row.id}`}
                  className="inline-flex min-h-9 items-center gap-0.5 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-teal-strong transition-colors hover:border-teal hover:bg-teal-soft/60"
                >
                  Detail <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Kartu kendaraan untuk HP & tablet (< 1024px).
 */
function VehicleCards({ rows }: { rows: VehicleRow[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-3 rounded-control border border-border p-4 transition-colors hover:border-teal/50">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col items-start gap-2">
              <PlateNumber value={row.plateNumber} />
              <div>
                <p className="font-heading text-base font-bold break-words text-ink">
                  {row.brand} {row.model}
                </p>
                <p className="text-sm text-muted">{vehicleDetail(row)}</p>
              </div>
            </div>
            <Link
              href={`/pelanggan/kendaraan/${row.id}`}
              className="inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-teal-strong hover:border-teal hover:bg-teal-soft/60"
            >
              Detail <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <p className="flex items-center gap-2 text-sm text-ink">
            <UserRound className="size-4 shrink-0 text-muted" aria-hidden />
            <span className="sr-only">Pemilik</span>
            <span className="break-words">
              {row.ownerName} <span className="text-muted">· {formatPhoneNumber(row.ownerPhone)}</span>
            </span>
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border pt-3 text-sm">
            <span className="flex items-center gap-1.5 text-ink tabular-nums">
              <Gauge className="size-4 text-muted" aria-hidden />
              <span className="sr-only">KM terakhir</span>
              {formatOdometer(row.lastOdometer)}
            </span>
            <span className="flex items-center gap-1.5 text-ink">
              <CalendarClock className="size-4 text-muted" aria-hidden />
              <span className="text-muted">Servis terakhir</span> <LastService date={row.lastServiceAt} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Daftar kendaraan: tabel di desktop, kartu di HP & tablet.
 */
export function VehicleList({ rows, params }: { rows: VehicleRow[]; params: ListParams }) {
  return (
    <>
      <VehicleTable rows={rows} params={params} />
      <VehicleCards rows={rows} />
    </>
  );
}
