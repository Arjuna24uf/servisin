import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatShortDate, formatTime } from "@/domain/dates";
import { WorkOrderDetailView, type SerializedWorkOrderDetail } from "@/features/work-orders/components/WorkOrderDetailView";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getWorkOrderDetail } from "@/server/queries/workOrders";

export const metadata: Metadata = { title: "Detail Work Order — SERVISIN" };

/**
 * Format tanggal + jam WIB, mis. "13 Des 2026, 08:30".
 */
function formatDateTimeWib(date: Date): string {
  const year = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", year: "numeric" }).format(date);
  return `${formatShortDate(date)} ${year}, ${formatTime(date)}`;
}

/**
 * Halaman Detail Work Order (Phase 3), mengikuti panel atas-kanan referensi Model A.
 */
export default async function WorkOrderDetailPage({ params }: PageProps<"/work-order/[id]">) {
  await requireRole(...rolesForPath("/work-order"));
  const { id } = await params;
  const detail = await getWorkOrderDetail(id);
  if (!detail) notFound();

  const serialized: SerializedWorkOrderDetail = {
    ...detail,
    createdAtLabel: formatDateTimeWib(detail.createdAt),
    approvalAtLabel: detail.approvalAt ? formatDateTimeWib(detail.approvalAt) : null,
    statusHistory: detail.statusHistory.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      note: h.note,
      changedByName: h.changedByName,
      changedAtLabel: formatDateTimeWib(h.changedAt),
    })),
  };

  return <WorkOrderDetailView wo={serialized} />;
}
