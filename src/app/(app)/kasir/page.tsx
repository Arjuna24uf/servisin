import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/feedback/ModulePlaceholder";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Kasir / Transaksi — SERVISIN" };

/**
 * Halaman Kasir / Transaksi (menyusul di Phase 5). Role dicek di server.
 */
export default async function CashierPage() {
  await requireRole(...rolesForPath("/kasir"));
  return (
    <ModulePlaceholder
      title="Kasir / Transaksi"
      subtitle="Proses pembayaran servis atau pembelian sparepart."
      illustration="cash-register"
      phase={5}
      features={["Bayar dari Work Order", "Penjualan sparepart langsung", "Voucher & kembalian", "Nota cetak & WhatsApp"]}
    />
  );
}
