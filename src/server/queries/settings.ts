/**
 * Query server untuk halaman Pengaturan Bengkel (Phase 6 — khusus Admin).
 */

import { formatDayMonthYear, formatTime } from "@/domain/dates";
import { sortBy } from "@/domain/sorting/bubbleSort";
import { prisma } from "@/server/db";

export type SettingsPageData = {
  workshop: {
    name: string;
    address: string;
    phone: string;
    dailyRevenueTarget: number;
    demoData: boolean;
  };
  staff: Array<{
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "KASIR";
    isActive: boolean;
    lastLoginLabel: string;
  }>;
};

/**
 * Ambil profil bengkel dan daftar akun karyawan (tanpa hash password).
 */
export async function getSettingsPageData(): Promise<SettingsPageData> {
  const [workshop, users] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 } }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true },
    }),
  ]);

  const sortedUsers = sortBy(users, (u) => u.name, "asc");

  return {
    workshop: {
      name: workshop?.name ?? "Bengkel Servisin",
      address: workshop?.address ?? "Jl. Raya Contoh No. 21, Jakarta Timur",
      phone: workshop?.phone ?? "081200001234",
      dailyRevenueTarget: workshop?.dailyRevenueTarget ?? 0,
      demoData: workshop?.demoData ?? false,
    },
    staff: sortedUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      lastLoginLabel: u.lastLoginAt
        ? `${formatDayMonthYear(u.lastLoginAt)}, ${formatTime(u.lastLoginAt)}`
        : "Belum pernah masuk",
    })),
  };
}
