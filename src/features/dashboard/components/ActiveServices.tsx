import { Timer, Wrench } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDuration, formatTime } from "@/domain/dates";
import type { KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";
import { getInitials } from "@/lib/initials";
import type { CurrentService } from "@/server/queries/dashboard";
import { PROGRESS_STEPS, progressStep } from "../metrics";

const AVATAR_TONES = ["bg-teal-soft text-teal-strong", "bg-info-soft text-info-strong", "bg-orange-soft text-orange-strong", "bg-success-soft text-success-strong"];

/**
 * Warna avatar tetap untuk nama yang sama (dari jumlah kode huruf).
 */
function avatarTone(name: string): string {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

/**
 * Avatar inisial + nama mekanik (nama tidak dipotong), atau tanda belum ditugaskan.
 */
function MechanicChip({ name }: { name: string | null }) {
  if (!name) return <span className="text-sm text-muted italic">Belum ditugaskan</span>;
  return (
    <span className="flex items-center gap-2">
      <span className={cx("grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold", avatarTone(name))} aria-hidden>
        {getInitials(name)}
      </span>
      <span className="text-sm text-ink">{name}</span>
    </span>
  );
}

/**
 * Indikator 4 tahap pengerjaan + teks "Tahap n/4" (tidak bergantung warna).
 */
function StageProgress({ column }: { column: KanbanColumn }) {
  const step = progressStep(column);
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex flex-1 gap-1" aria-hidden>
        {Array.from({ length: PROGRESS_STEPS }, (_, index) => (
          <span key={index} className={cx("h-1.5 flex-1 rounded-full", index < step ? (step === PROGRESS_STEPS ? "bg-success" : "bg-teal") : "bg-neutral-soft")} />
        ))}
      </span>
      <span className="text-xs font-semibold whitespace-nowrap text-muted">
        Tahap {step}/{PROGRESS_STEPS}
      </span>
    </span>
  );
}

/**
 * Jam masuk + lama di bengkel.
 */
function TimeIn({ service, now }: { service: CurrentService; now: Date }) {
  return (
    <span className="flex items-center gap-1 text-xs text-muted">
      <Timer className="size-3.5 shrink-0" aria-hidden />
      Masuk {formatTime(service.createdAt)} · {formatDuration(now.getTime() - service.createdAt.getTime())}
    </span>
  );
}

/**
 * Tabel desktop (≥ 1024px): Plat, Kendaraan, Pekerjaan, Mekanik, Status, Progress.
 */
function ServicesTable({ services, now }: { services: CurrentService[]; now: Date }) {
  return (
    <div className="-mx-4 hidden md:-mx-5 lg:block">
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-[15%]" />
          <col className="w-[19%]" />
          <col className="w-[22%]" />
          <col className="w-[17%]" />
          <col className="w-[12%]" />
          <col className="w-[15%]" />
        </colgroup>
        <thead>
          <tr className="border-y border-border bg-canvas text-xs font-semibold text-muted">
            <th className="py-2.5 pr-3 pl-5 font-semibold">Plat Nomor</th>
            <th className="py-2.5 pr-3 font-semibold">Kendaraan</th>
            <th className="py-2.5 pr-3 font-semibold">Pekerjaan</th>
            <th className="py-2.5 pr-3 font-semibold">Mekanik</th>
            <th className="py-2.5 pr-3 font-semibold">Status</th>
            <th className="py-2.5 pr-5 font-semibold">Progress</th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr key={service.id} className="h-[72px] border-b border-border/70 transition-colors last:border-0 hover:bg-canvas/60">
              <td className="py-3 pr-3 pl-5 align-middle">
                <PlateNumber value={service.plateNumber} />
                <p className="mt-1 font-mono text-[11px] text-muted">{service.code}</p>
              </td>
              <td className="py-3 pr-3 align-middle">
                <p className="font-semibold text-ink">{service.vehicle}</p>
                <div className="mt-1">
                  <TimeIn service={service} now={now} />
                </div>
              </td>
              <td className="py-3 pr-3 align-middle text-ink">{service.job}</td>
              <td className="py-3 pr-3 align-middle">
                <MechanicChip name={service.mechanic} />
              </td>
              <td className="py-3 pr-3 align-middle">
                <StatusBadge status={service.column} />
              </td>
              <td className="py-3 pr-5 align-middle">
                <StageProgress column={service.column} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Kartu bertumpuk untuk HP & tablet (< 1024px). Teks panjang turun ke baris
 * baru, tidak dipotong.
 */
function ServiceCards({ services, now }: { services: CurrentService[]; now: Date }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
      {services.map((service) => (
        <li key={service.id} className="flex flex-col gap-3 rounded-control border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PlateNumber value={service.plateNumber} />
            <StatusBadge status={service.column} />
          </div>
          <div>
            <p className="font-semibold break-words text-ink">{service.vehicle}</p>
            <p className="mt-0.5 text-sm break-words text-muted">{service.job}</p>
          </div>
          <StageProgress column={service.column} />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
            <MechanicChip name={service.mechanic} />
            <TimeIn service={service} now={now} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Mobil yang sedang di bengkel (WO belum lunas), dari yang paling lama masuk.
 */
export function ActiveServices({ services, now }: { services: CurrentService[]; now: Date }) {
  return (
    <Card>
      <div className="mb-4 flex items-start gap-2.5">
        <Wrench className="mt-0.5 size-5 text-teal-strong" aria-hidden />
        <div>
          <h2 className="font-heading text-base font-bold text-ink">Servis Berjalan</h2>
          <p className="text-xs text-muted">{services.length} WO belum lunas · urut dari yang paling lama masuk</p>
        </div>
      </div>
      {services.length === 0 ? (
        <EmptyState illustration="vehicle-on-lift" title="Tidak ada mobil di bengkel" description="Semua pekerjaan sudah selesai dan lunas." />
      ) : (
        <>
          <ServicesTable services={services} now={now} />
          <ServiceCards services={services} now={now} />
        </>
      )}
    </Card>
  );
}
