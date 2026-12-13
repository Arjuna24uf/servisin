import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Gudang (Sparepart & Jasa) — SERVISIN" };

/**
 * Halaman Gudang (Sparepart & Jasa) (menyusul di Phase 4). Role dicek di server.
 */
export default async function InventoryPage() {
  await requireRole(...rolesForPath("/gudang"));
  return (
    <ModulePlaceholder
      title="Gudang (Sparepart & Jasa)"
      subtitle="Kelola stok sparepart dan katalog jasa servis."
      illustration="empty-inventory"
      phase={4}
      features={["Daftar & stok sparepart", "Riwayat mutasi stok", "Katalog jasa servis", "Urutkan dengan Bubble Sort"]}
    />
  );
}
