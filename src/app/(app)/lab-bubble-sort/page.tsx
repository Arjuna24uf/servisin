import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Lab Bubble Sort — SERVISIN" };

/**
 * Halaman Lab Bubble Sort (menyusul di Phase 6). Role dicek di server.
 */
export default async function BubbleSortLabPage() {
  await requireRole(...rolesForPath("/lab-bubble-sort"));
  return (
    <ModulePlaceholder
      title="Lab Bubble Sort"
      subtitle="Lihat cara kerja Bubble Sort langkah demi langkah."
      illustration="report-chart"
      phase={6}
      features={["Animasi per langkah", "Penghitung perbandingan & tukar", "Panel kode sumber", "Data bengkel asli"]}
    />
  );
}
