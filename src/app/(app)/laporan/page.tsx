import type { Metadata } from "next";
import { rolesForPath } from "@/features/navigation/navItems";
import { ReportsWorkspace } from "@/features/reports/components/ReportsWorkspace";
import { requireRole } from "@/server/auth/dal";
import { getReportPageData } from "@/server/queries/reports";

export const metadata: Metadata = { title: "Laporan — SERVISIN" };

/**
 * Halaman Laporan (Model A — Phase 6). Role khusus ADMIN dicek di server.
 */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; dari?: string; sampai?: string }>;
}) {
  await requireRole(...rolesForPath("/laporan"));
  const params = await searchParams;
  const data = await getReportPageData(params);
  return <ReportsWorkspace data={data} />;
}
