import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Pengaturan — SERVISIN" };

/**
 * Halaman Pengaturan (menyusul di Phase 6). Role dicek di server.
 */
export default async function SettingsPage() {
  await requireRole(...rolesForPath("/pengaturan"));
  return (
    <ModulePlaceholder
      title="Pengaturan"
      subtitle="Profil bengkel, akun karyawan, dan tampilan."
      illustration="toolbox"
      phase={6}
      features={["Profil bengkel", "Daftar akun karyawan", "Target omzet harian"]}
    />
  );
}
