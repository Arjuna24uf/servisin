"use server";

/**
 * Server action pembaruan profil bengkel (khusus Admin — Phase 6).
 */

import { revalidatePath } from "next/cache";
import { AppError, GagalSimpanError, ValidasiError, toUserMessage } from "@/domain/errors";
import { authorizeAction } from "@/server/auth/dal";
import { prisma } from "@/server/db";
import { validateWorkshopSetting, type WorkshopSettingInput } from "./validation";

export type SettingsActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; field?: string };

/**
 * Simpan perubahan profil bengkel dan target omzet harian.
 */
export async function updateWorkshopSettingAction(
  payload: WorkshopSettingInput,
): Promise<SettingsActionResult> {
  try {
    const user = await authorizeAction("ADMIN");
    const validated = validateWorkshopSetting(payload);

    await prisma.$transaction(async (tx) => {
      await tx.workshopSetting.upsert({
        where: { id: 1 },
        update: {
          name: validated.name,
          address: validated.address,
          phone: validated.phone,
          dailyRevenueTarget: validated.dailyRevenueTarget,
        },
        create: {
          id: 1,
          name: validated.name,
          address: validated.address,
          phone: validated.phone,
          dailyRevenueTarget: validated.dailyRevenueTarget,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "UBAH_PROFIL_BENGKEL",
          entity: "WorkshopSetting",
          entityId: "1",
          detail: validated,
        },
      });
    });

    revalidatePath("/pengaturan");
    revalidatePath("/beranda");
    revalidatePath("/kasir");

    return { ok: true, message: "Profil bengkel berhasil diperbarui." };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        ok: false,
        message: error.message,
        field: error instanceof ValidasiError ? error.field : undefined,
      };
    }
    console.error("[settings-action]", error);
    return { ok: false, message: toUserMessage(new GagalSimpanError()) };
  }
}
