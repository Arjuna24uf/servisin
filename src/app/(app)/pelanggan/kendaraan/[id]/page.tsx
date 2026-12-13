import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatShortDate } from "@/domain/dates";
import { formatOdometer } from "@/features/customers/format";
import { computeNextServiceEstimate, SERVICE_INTERVAL_KM, SERVICE_INTERVAL_MONTHS } from "@/features/customers/validation";
import { VehicleDetailView, type SerializedVehicleDetail } from "@/features/customers/components/VehicleDetailView";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getVehicleDetail } from "@/server/queries/customers";

export const metadata: Metadata = { title: "Detail Kendaraan — SERVISIN" };

/**
 * Format tanggal pendek lengkap dengan tahun, mis. "09 Des 2026".
 */
function formatDateWithYear(date: Date): string {
  const year = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", year: "numeric" }).format(date);
  return `${formatShortDate(date)} ${year}`;
}

/**
 * Halaman Detail Kendaraan (Phase 2b): identitas mobil, tombol ubah,
 * riwayat servis, info pemilik, dan pengingat servis berikutnya (Model A).
 */
export default async function VehicleDetailPage({ params }: PageProps<"/pelanggan/kendaraan/[id]">) {
  await requireRole(...rolesForPath("/pelanggan"));
  const { id } = await params;
  const detail = await getVehicleDetail(id);
  if (!detail) notFound();

  const lastServiceAt = detail.history[0]?.createdAt ?? null;
  const fallback = computeNextServiceEstimate(detail.lastOdometer, lastServiceAt);
  const nextOdometer = detail.activeReminder?.nextOdometer ?? fallback.nextOdometer;
  const nextDate = detail.activeReminder?.nextDate ?? fallback.nextDate;

  const reminderText = nextDate
    ? `+ ${formatOdometer(SERVICE_INTERVAL_KM)} (${formatOdometer(nextOdometer)}) atau ${SERVICE_INTERVAL_MONTHS} bulan (${formatDateWithYear(nextDate)})`
    : `+ ${formatOdometer(SERVICE_INTERVAL_KM)} (${formatOdometer(nextOdometer)}) atau ${SERVICE_INTERVAL_MONTHS} bulan sejak servis pertama`;

  const serialized: SerializedVehicleDetail = {
    id: detail.id,
    plateNumber: detail.plateNumber,
    brand: detail.brand,
    model: detail.model,
    year: detail.year,
    color: detail.color,
    vin: detail.vin,
    lastOdometer: detail.lastOdometer,
    owner: detail.owner,
    history: detail.history.map((item) => ({
      id: item.id,
      code: item.code,
      odometer: item.odometer,
      title: item.title,
      summary: item.summary,
      totalAmount: item.totalAmount,
      column: item.column,
      dateLabel: formatDateWithYear(item.createdAt),
    })),
    reminderText,
  };

  return <VehicleDetailView vehicle={serialized} />;
}
