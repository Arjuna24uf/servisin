import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Work Order (WO) — SERVISIN" };

/**
 * Halaman Work Order (WO) (menyusul di Phase 3). Role dicek di server.
 */
export default async function WorkOrderPage() {
  await requireRole(...rolesForPath("/work-order"));
  return (
    <ModulePlaceholder
      title="Work Order (WO)"
      subtitle="Kelola dan pantau progres pekerjaan servis."
      illustration="empty-work-orders"
      phase={3}
      features={["Papan kanban 5 status", "Buat WO & estimasi", "ACC pelanggan", "Riwayat perubahan status"]}
    />
  );
}
