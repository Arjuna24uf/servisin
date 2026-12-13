import type { Metadata } from "next";
import { BubbleSortLabWorkspace } from "@/features/bubble-sort-lab/components/BubbleSortLabWorkspace";
import { rolesForPath } from "@/features/navigation/navItems";
import { requireRole } from "@/server/auth/dal";
import { getBubbleSortLabData } from "@/server/queries/bubbleSortLab";

export const metadata: Metadata = { title: "Lab Bubble Sort — SERVISIN" };

/**
 * Halaman Lab Bubble Sort (Model A — Phase 6). Admin & Kasir boleh mengakses.
 */
export default async function BubbleSortLabPage() {
  await requireRole(...rolesForPath("/lab-bubble-sort"));
  const data = await getBubbleSortLabData();
  return <BubbleSortLabWorkspace data={data} />;
}
