import { Timer, Wrench } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDuration, formatTime } from "@/domain/dates";
import type { KanbanColumn } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";
import { getInitials } from "@/lib/initials";
import type { CurrentService } from "@/server/queries/dashboard";

const STEP_INDEX: Record<KanbanColumn, number> = { ANTRE: 1, TUNGGU_ACC: 2, DIKERJAKAN: 3, SELESAI: 4, LUNAS: 4 };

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
 * Avatar inisial + nama mekanik, atau tanda belum ditugaskan.
 */
function MechanicChip({ name }: { name: string | null }) {
  if (!name) return <span className="text-sm text-muted italic">Belum ditugaskan</span>;
  return (
    <span className="flex items-center gap-2">
      <span className={cx("grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold", avatarTone(name))} aria-hidden>
        {getInitials(name)}
      </span>
      <span className="text-sm whitespace-nowrap">{name}</span>
    </span>
  );
}

/**
 * Indikator 4 tahap pengerjaan.
 */
function StageBar({ column }: { column: KanbanColumn }) {
  const step = STEP_INDEX[column];
  return (
    <span className="flex gap-1" role="img" aria-label={`Tahap ${step} dari 4`}>
      {[1, 2, 3, 4].map((index) => (
        <span key={index} className={cx("h-1.5 flex-1 rounded-full", index <= step ? (step === 4 ? "bg-success" : "bg-teal") : "bg-neutral-soft")} />
      ))}
    </span>
  );
}

/**
 * Mobil yang sedang di bengkel, dari yang paling lama masuk. Tabel di
 * tablet/desktop, kartu di HP.
 */
export function ActiveServices({ services, now }: { services: CurrentService[]; now: Date }) {
  return (
    <Card>
      <CardHeader title="Servis Berjalan" subtitle={`${services.length} mobil · urut dari yang paling lama masuk`} icon={<Wrench />} />
      {services.length === 0 ? (
        <EmptyState illustration="vehicle-on-lift" title="Tidak ada mobil di bengkel" description="Semua pekerjaan sudah selesai dan lunas." />
      ) : (
        <>
          <div className="-mx-5 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-canvas/70 text-[11px] tracking-wider text-muted uppercase">
                  <th className="py-2.5 pr-3 pl-5 font-semibold">Plat Nomor</th>
                  <th className="py-2.5 pr-3 font-semibold">Kendaraan</th>
                  <th className="py-2.5 pr-3 font-semibold">Pekerjaan</th>
                  <th className="py-2.5 pr-3 font-semibold">Mekanik</th>
                  <th className="w-40 py-2.5 pr-5 font-semibold">Progress</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id} className="border-b border-border/70 transition-colors last:border-0 hover:bg-canvas/60">
                    <td className="py-3.5 pr-3 pl-5 align-top">
                      <PlateNumber value={service.plateNumber} />
                      <p className="mt-1.5 font-mono text-[11px] whitespace-nowrap text-muted">{service.code}</p>
                    </td>
                    <td className="py-3.5 pr-3 align-top">
                      <p className="font-semibold text-ink">{service.vehicle}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs whitespace-nowrap text-muted">
                        <Timer className="size-3.5" aria-hidden />
                        {formatTime(service.createdAt)} · {formatDuration(now.getTime() - service.createdAt.getTime())}
                      </p>
                    </td>
                    <td className="max-w-56 py-3.5 pr-3 align-top text-muted">{service.job}</td>
                    <td className="py-3.5 pr-3 align-top">
                      <MechanicChip name={service.mechanic} />
                    </td>
                    <td className="py-3.5 pr-5 align-top">
                      <div className="flex flex-col gap-2">
                        <StatusBadge status={service.column} className="self-start" />
                        <StageBar column={service.column} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {services.map((service) => (
              <li key={service.id} className="rounded-control border border-border p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <PlateNumber value={service.plateNumber} />
                  <StatusBadge status={service.column} />
                </div>
                <p className="mt-2 font-semibold text-ink">{service.vehicle}</p>
                <p className="mt-0.5 text-sm text-muted">{service.job}</p>
                <div className="my-3">
                  <StageBar column={service.column} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <MechanicChip name={service.mechanic} />
                  <span className="flex items-center gap-1 text-xs whitespace-nowrap text-muted">
                    <Timer className="size-3.5" aria-hidden />
                    {formatDuration(now.getTime() - service.createdAt.getTime())}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
