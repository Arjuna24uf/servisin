import type { Metadata } from "next";
import { CashierWorkspace } from "@/features/cashier/components/CashierWorkspace";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getCashierWorkspaceData } from "@/server/queries/cashier";

export const metadata: Metadata = { title: "Kasir / Transaksi — SERVISIN" };

/**
 * Halaman Kasir / Transaksi (Model A — Phase 5). Role dicek di server.
 */
export default async function CashierPage({
  searchParams,
}: {
  searchParams: Promise<{ wo?: string }>;
}) {
  await requireRole(...rolesForPath("/kasir"));
  const params = await searchParams;
  const data = await getCashierWorkspaceData(params.wo);
  return <CashierWorkspace data={data} />;
}
