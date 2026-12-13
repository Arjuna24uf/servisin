import type { Metadata } from "next";
import { InventoryWorkspace } from "@/features/inventory/components/InventoryWorkspace";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getInventoryPageData } from "@/server/queries/inventory";

export const metadata: Metadata = { title: "Gudang (Sparepart & Jasa) — SERVISIN" };

/**
 * Halaman Gudang (Phase 4), mengikuti panel kiri-bawah referensi Model A.
 * Admin & Kasir boleh melihat stok; perubahan master data & harga modal khusus Admin.
 */
export default async function InventoryPage() {
  const user = await requireRole(...rolesForPath("/gudang"));
  const data = await getInventoryPageData(user.role === "ADMIN");

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 md:gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-ink md:text-[26px]">Gudang (Sparepart & Jasa)</h1>
          {data.isDemo && (
            <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
              Data demo
            </span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-muted">
          {data.isAdmin
            ? "Kelola stok sparepart, riwayat mutasi stok, dan katalog jasa servis."
            : "Pantau ketersediaan stok sparepart dan tarif jasa servis bengkel."}
        </p>
      </div>

      <InventoryWorkspace data={data} />
    </div>
  );
}
