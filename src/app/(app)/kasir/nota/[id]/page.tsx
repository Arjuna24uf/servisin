import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TransactionReceiptView } from "@/features/cashier/components/TransactionReceiptView";
import { rolesForPath } from "@/features/navigation/navItems";
import { getAsset } from "@/lib/assets";
import { requireRole } from "@/server/auth/dal";
import { getTransactionReceiptData } from "@/server/queries/cashier";

export const metadata: Metadata = { title: "Nota Transaksi — SERVISIN" };

/**
 * Halaman Nota Transaksi 80mm (Model A — Phase 5). Role dicek di server.
 */
export default async function TransactionReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  await requireRole(...rolesForPath("/kasir"));
  const { id } = await params;
  const query = await searchParams;
  const receipt = await getTransactionReceiptData(id);
  if (!receipt) notFound();

  const logo = getAsset("servisin-logo-mono");
  return <TransactionReceiptView receipt={receipt} isNew={query.baru === "1"} logoSrc={logo.src} />;
}
