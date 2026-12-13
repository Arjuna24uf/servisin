import type { Metadata } from "next";
import { rolesForPath } from "@/features/navigation/navItems";
import { SettingsWorkspace } from "@/features/settings/components/SettingsWorkspace";
import { requireRole } from "@/server/auth/dal";
import { getSettingsPageData } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Pengaturan — SERVISIN" };

/**
 * Halaman Pengaturan Bengkel (Phase 6). Role khusus ADMIN dicek di server.
 */
export default async function SettingsPage() {
  await requireRole(...rolesForPath("/pengaturan"));
  const data = await getSettingsPageData();
  return <SettingsWorkspace data={data} />;
}
