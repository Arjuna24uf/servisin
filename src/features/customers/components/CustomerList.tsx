import { CalendarClock, CarFront, Mail, Phone } from "lucide-react";
import { formatPhoneNumber } from "@/domain/validation";
import type { CustomerRow } from "@/server/queries/customers";
import type { ListParams } from "../listParams";
import { EditCustomerButton } from "./CustomerModals";
import { LastService } from "./LastService";
import { SortHeader } from "./ListControls";

/**
 * Tabel pelanggan untuk layar ≥ 1024px.
 */
function CustomerTable({ rows, params }: { rows: CustomerRow[]; params: ListParams }) {
  return (
    <div className="-mx-4 hidden md:-mx-5 lg:block">
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-[24%]" />
          <col className="w-[18%]" />
          <col className="w-[22%]" />
          <col className="w-[13%]" />
          <col className="w-[14%]" />
          <col className="w-[9%]" />
        </colgroup>
        <thead>
          <tr className="border-y border-border bg-canvas text-xs text-muted">
            <SortHeader params={params} sortKey="nama" label="Nama" className="pr-3 pl-5" />
            <th scope="col" className="py-1 pr-3 font-semibold">
              No HP
            </th>
            <th scope="col" className="py-1 pr-3 font-semibold">
              Email
            </th>
            <SortHeader params={params} sortKey="mobil" label="Jumlah Mobil" className="pr-3" />
            <SortHeader params={params} sortKey="servis" label="Servis Terakhir" className="pr-3" />
            <th scope="col" className="py-1 pr-5 text-right font-semibold">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="h-16 border-b border-border/70 transition-colors last:border-0 hover:bg-canvas/60">
              <td className="py-3 pr-3 pl-5 align-middle font-semibold break-words text-ink">{row.name}</td>
              <td className="py-3 pr-3 align-middle whitespace-nowrap text-ink">{formatPhoneNumber(row.phone)}</td>
              <td className="py-3 pr-3 align-middle break-words text-ink">{row.email ?? <span className="text-muted">–</span>}</td>
              <td className="py-3 pr-3 align-middle text-ink">
                <span className="font-semibold tabular-nums">{row.vehicleCount}</span> <span className="text-muted">mobil</span>
              </td>
              <td className="py-3 pr-3 align-middle text-ink">
                <LastService date={row.lastServiceAt} />
              </td>
              <td className="py-3 pr-5 text-right align-middle">
                <EditCustomerButton customer={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Kartu pelanggan untuk HP & tablet (< 1024px). Teks panjang turun baris.
 */
function CustomerCards({ rows }: { rows: CustomerRow[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-3 rounded-control border border-border p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="font-heading text-base font-bold break-words text-ink">{row.name}</p>
              <p className="flex items-center gap-2 text-sm text-ink">
                <Phone className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="sr-only">No HP</span>
                {formatPhoneNumber(row.phone)}
              </p>
              {row.email && (
                <p className="flex items-center gap-2 text-sm break-all text-ink">
                  <Mail className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="sr-only">Email</span>
                  {row.email}
                </p>
              )}
            </div>
            <EditCustomerButton customer={row} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border pt-3 text-sm">
            <span className="flex items-center gap-1.5 text-ink">
              <CarFront className="size-4 text-muted" aria-hidden />
              <span className="font-semibold tabular-nums">{row.vehicleCount}</span> mobil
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
 * Daftar pelanggan: tabel di desktop, kartu di HP & tablet.
 */
export function CustomerList({ rows, params }: { rows: CustomerRow[]; params: ListParams }) {
  return (
    <>
      <CustomerTable rows={rows} params={params} />
      <CustomerCards rows={rows} />
    </>
  );
}
