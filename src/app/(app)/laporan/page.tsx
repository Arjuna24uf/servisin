import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Laporan — SERVISIN" };

/**
 * Halaman Laporan (menyusul di Phase 6). Role dicek di server.
 */
export default async function ReportsPage() {
  await requireRole(...rolesForPath("/laporan"));
  return (
    <ModulePlaceholder
      title="Laporan"
      subtitle="Ringkasan omzet, transaksi, dan performa bengkel."
      illustration="analytics-illustration"
      phase={6}
      features={["Omzet harian & bulanan", "Grafik pendapatan", "Peringkat jasa & sparepart", "Ekspor CSV"]}
    />
  );
}
