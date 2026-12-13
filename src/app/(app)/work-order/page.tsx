import type { Metadata } from "next";
import { WorkOrderBoard } from "@/features/work-orders/components/WorkOrderBoard";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getWorkOrderBoardData } from "@/server/queries/workOrders";

export const metadata: Metadata = { title: "Work Order (WO) — SERVISIN" };

/**
 * Halaman Papan Kanban Work Order (Phase 3), mengikuti referensi Model A.
 * Semua role (Admin & Kasir) boleh mengakses; hak akses dicek di server.
 */
export default async function WorkOrderPage() {
  await requireRole(...rolesForPath("/work-order"));
  const board = await getWorkOrderBoardData();

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 md:gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-ink md:text-[26px]">Work Order (WO)</h1>
          {board.isDemo && (
            <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
              Data demo
            </span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-muted">Kelola dan pantau progres pekerjaan servis kendaraan di bengkel.</p>
      </div>

      <WorkOrderBoard
        initialCards={board.cards}
        mechanics={board.mechanics}
        vehicles={board.vehicles}
        catalog={board.catalog}
      />
    </div>
  );
}
