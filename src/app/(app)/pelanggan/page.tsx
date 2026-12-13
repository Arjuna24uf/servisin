import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Pelanggan & Kendaraan — SERVISIN" };

/**
 * Halaman Pelanggan & Kendaraan (menyusul di Phase 2). Role dicek di server.
 */
export default async function CustomersPage() {
  await requireRole(...rolesForPath("/pelanggan"));
  return (
    <ModulePlaceholder
      title="Pelanggan & Kendaraan"
      subtitle="Kelola data pelanggan dan kendaraan yang servis di bengkel."
      illustration="empty-customers"
      phase={2}
      features={["Cari pelanggan & plat", "Registrasi mobil masuk", "Detail & riwayat kendaraan", "Pengingat servis berikutnya"]}
    />
  );
}
