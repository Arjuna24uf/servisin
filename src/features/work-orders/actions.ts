"use server";

import { revalidatePath } from "next/cache";
import { formatDocumentCode } from "@/domain/codes";
import { toWibDateKey } from "@/domain/dates";
import { SudahLunasError, ValidasiError, toUserMessage } from "@/domain/errors";
import type { WorkStatus } from "@/domain/work-order/status";
import { authorizeAction } from "@/server/auth/dal";
import { prisma } from "@/server/db";
import {
  assertSparepartStockAvailable,
  sumWorkOrderItems,
  validateCreateWorkOrderInput,
  validateItemQuantity,
  validateStatusTransition,
  type RawCreateWorkOrderInput,
} from "./validation";

export type WorkOrderActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string; field?: string };

/**
 * Ubah error server action menjadi respons ramah pengguna (try/catch).
 */
function toActionFailure(error: unknown): WorkOrderActionResult<never> {
  if (error instanceof ValidasiError) {
    return { ok: false, message: error.message, field: error.field };
  }
  return { ok: false, message: toUserMessage(error) };
}

/**
 * Hasilkan kode WO unik untuk hari WIB berjalan, mis. WO-20261213-007.
 */
async function nextWorkOrderCode(now: Date): Promise<string> {
  const prefix = `WO-${toWibDateKey(now)}-`;
  const latest = await prisma.workOrder.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: "desc" },
    select: { code: true },
  });
  const lastSeq = latest ? Number(latest.code.slice(prefix.length)) : 0;
  return formatDocumentCode("WO", now, (Number.isFinite(lastSeq) ? lastSeq : 0) + 1);
}

/**
 * Buat Work Order baru (termasuk opsi 1 item jasa/sparepart awal) secara atomik.
 * Bila stok sparepart kurang, seluruh transaksi dibatalkan tanpa data setengah jadi.
 */
export async function createWorkOrderAction(
  raw: RawCreateWorkOrderInput & { initialServiceId?: string | null },
): Promise<WorkOrderActionResult<{ id: string; code: string }>> {
  try {
    const user = await authorizeAction("ADMIN", "KASIR");
    const data = validateCreateWorkOrderInput(raw);
    const now = new Date();

    const created = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.findUnique({
        where: { id: data.vehicleId },
        select: { id: true, lastOdometer: true },
      });
      if (!vehicle) throw new ValidasiError("Kendaraan tidak ditemukan.", "vehicleId");

      const code = await nextWorkOrderCode(now);

      let initialService: { id: string; name: string; price: number } | null = null;
      if (raw.initialServiceId?.trim()) {
        initialService = await tx.service.findUnique({
          where: { id: raw.initialServiceId.trim() },
          select: { id: true, name: true, price: true },
        });
      }

      const estimatedTotal = initialService?.price ?? 0;

      const wo = await tx.workOrder.create({
        data: {
          code,
          vehicleId: data.vehicleId,
          mechanicId: data.mechanicId,
          createdById: user.id,
          odometer: data.odometer,
          complaint: data.complaint,
          notes: data.notes,
          workStatus: "ANTRE",
          paymentStatus: "BELUM_BAYAR",
          approvalStatus: "MENUNGGU",
          estimatedTotal,
          ...(initialService
            ? {
                items: {
                  create: {
                    type: "JASA",
                    serviceId: initialService.id,
                    name: initialService.name,
                    quantity: 1,
                    unitPrice: initialService.price,
                    subtotal: initialService.price,
                  },
                },
              }
            : {}),
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: "ANTRE",
              note: "Work Order dibuat",
              changedById: user.id,
            },
          },
        },
        select: { id: true, code: true },
      });

      if (data.odometer > vehicle.lastOdometer) {
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { lastOdometer: data.odometer },
        });
      }

      return wo;
    });

    revalidatePath("/work-order");
    revalidatePath("/beranda");
    return { ok: true, message: `Work Order ${created.code} berhasil dibuat.`, data: created };
  } catch (error) {
    return toActionFailure(error);
  }
}

/**
 * Ubah status Work Order dengan pengecekan state machine (`assertTransition`).
 * Menolak transisi tidak sah dan mencatat setiap perubahan di `WorkOrderStatusHistory`.
 */
export async function transitionWorkOrderStatusAction(
  workOrderId: string,
  nextStatus: WorkStatus,
  note?: string | null,
): Promise<WorkOrderActionResult> {
  try {
    const user = await authorizeAction("ADMIN", "KASIR");

    const updatedCode = await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        select: { id: true, code: true, workStatus: true, paymentStatus: true },
      });
      if (!wo) throw new ValidasiError("Work Order tidak ditemukan.");
      if (wo.paymentStatus === "LUNAS") throw new SudahLunasError();

      const cleanedNote = validateStatusTransition(wo.workStatus, nextStatus, note);

      const extraData: {
        approvalStatus?: "DISETUJUI" | "DITOLAK";
        approvalAt?: Date;
        approvalNote?: string | null;
        cancelReason?: string | null;
      } = {};

      if (wo.workStatus === "TUNGGU_ACC" && nextStatus === "DIKERJAKAN") {
        extraData.approvalStatus = "DISETUJUI";
        extraData.approvalAt = new Date();
        extraData.approvalNote = cleanedNote ?? "Disetujui pelanggan";
      } else if (nextStatus === "DIBATALKAN") {
        extraData.cancelReason = cleanedNote;
        if (wo.workStatus === "TUNGGU_ACC") {
          extraData.approvalStatus = "DITOLAK";
        }
      }

      await tx.workOrder.update({
        where: { id: wo.id },
        data: { workStatus: nextStatus, ...extraData },
      });

      await tx.workOrderStatusHistory.create({
        data: {
          workOrderId: wo.id,
          fromStatus: wo.workStatus,
          toStatus: nextStatus,
          note: cleanedNote ?? (nextStatus === "DIKERJAKAN" ? "ACC pelanggan disetujui, pengerjaan dimulai" : null),
          changedById: user.id,
        },
      });

      return wo.code;
    });

    revalidatePath("/work-order");
    revalidatePath(`/work-order/${workOrderId}`);
    revalidatePath("/beranda");
    return { ok: true, message: `Status ${updatedCode} berhasil diperbarui.` };
  } catch (error) {
    return toActionFailure(error);
  }
}

/**
 * Tambahkan item Jasa atau Sparepart ke dalam Work Order.
 * Memeriksa ketersediaan stok sparepart secara ketat (StokTidakCukupError) tanpa data setengah jadi.
 */
export async function addWorkOrderItemAction(
  workOrderId: string,
  payload: { type: "JASA" | "SPAREPART"; catalogId: string; quantity: string | number },
): Promise<WorkOrderActionResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    const quantity = validateItemQuantity(payload.quantity);
    if (!payload.catalogId.trim()) throw new ValidasiError("Pilih item dari katalog terlebih dahulu.", "catalogId");

    await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        select: {
          id: true,
          workStatus: true,
          paymentStatus: true,
          items: { select: { id: true, sparepartId: true, quantity: true, subtotal: true } },
        },
      });
      if (!wo) throw new ValidasiError("Work Order tidak ditemukan.");
      if (wo.paymentStatus === "LUNAS") throw new SudahLunasError();
      if (wo.workStatus === "SELESAI" || wo.workStatus === "DIBATALKAN") {
        throw new ValidasiError("Item tidak bisa diubah pada Work Order yang sudah selesai atau dibatalkan.");
      }

      if (payload.type === "JASA") {
        const service = await tx.service.findUnique({
          where: { id: payload.catalogId },
          select: { id: true, name: true, price: true, isActive: true },
        });
        if (!service || !service.isActive) throw new ValidasiError("Jasa tidak ditemukan.", "catalogId");

        const subtotal = service.price * quantity;
        await tx.workOrderItem.create({
          data: {
            workOrderId: wo.id,
            type: "JASA",
            serviceId: service.id,
            name: service.name,
            quantity,
            unitPrice: service.price,
            subtotal,
          },
        });
      } else {
        const part = await tx.sparepart.findUnique({
          where: { id: payload.catalogId },
          select: { id: true, name: true, stock: true, sellingPrice: true, isActive: true },
        });
        if (!part || !part.isActive) throw new ValidasiError("Sparepart tidak ditemukan.", "catalogId");

        const existingQty = wo.items
          .filter((item) => item.sparepartId === part.id)
          .reduce((acc, item) => acc + item.quantity, 0);
        assertSparepartStockAvailable(part.name, part.stock, existingQty + quantity);

        const subtotal = part.sellingPrice * quantity;
        await tx.workOrderItem.create({
          data: {
            workOrderId: wo.id,
            type: "SPAREPART",
            sparepartId: part.id,
            name: part.name,
            quantity,
            unitPrice: part.sellingPrice,
            subtotal,
          },
        });
      }

      const updatedItems = await tx.workOrderItem.findMany({
        where: { workOrderId: wo.id },
        select: { subtotal: true },
      });
      await tx.workOrder.update({
        where: { id: wo.id },
        data: { estimatedTotal: sumWorkOrderItems(updatedItems) },
      });
    });

    revalidatePath("/work-order");
    revalidatePath(`/work-order/${workOrderId}`);
    revalidatePath("/beranda");
    return { ok: true, message: "Item pekerjaan berhasil ditambahkan." };
  } catch (error) {
    return toActionFailure(error);
  }
}

/**
 * Hapus satu item pekerjaan dari Work Order lalu hitung ulang estimasi total secara atomik.
 */
export async function removeWorkOrderItemAction(workOrderId: string, itemId: string): Promise<WorkOrderActionResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");

    await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        select: { id: true, workStatus: true, paymentStatus: true },
      });
      if (!wo) throw new ValidasiError("Work Order tidak ditemukan.");
      if (wo.paymentStatus === "LUNAS") throw new SudahLunasError();
      if (wo.workStatus === "SELESAI" || wo.workStatus === "DIBATALKAN") {
        throw new ValidasiError("Item tidak bisa dihapus pada Work Order yang sudah selesai atau dibatalkan.");
      }

      await tx.workOrderItem.deleteMany({ where: { id: itemId, workOrderId: wo.id } });
      const remaining = await tx.workOrderItem.findMany({
        where: { workOrderId: wo.id },
        select: { subtotal: true },
      });
      await tx.workOrder.update({
        where: { id: wo.id },
        data: { estimatedTotal: sumWorkOrderItems(remaining) },
      });
    });

    revalidatePath("/work-order");
    revalidatePath(`/work-order/${workOrderId}`);
    revalidatePath("/beranda");
    return { ok: true, message: "Item pekerjaan berhasil dihapus." };
  } catch (error) {
    return toActionFailure(error);
  }
}

/**
 * Perbarui informasi umum Work Order (mekanik, keluhan, odometer, catatan).
 */
export async function updateWorkOrderInfoAction(
  workOrderId: string,
  raw: { mechanicId?: string | null; complaint: string; odometer: string | number; notes?: string | null },
): Promise<WorkOrderActionResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    const validated = validateCreateWorkOrderInput({
      vehicleId: "existing",
      mechanicId: raw.mechanicId,
      odometer: raw.odometer,
      complaint: raw.complaint,
      notes: raw.notes,
    });

    await prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        mechanicId: validated.mechanicId,
        complaint: validated.complaint,
        odometer: validated.odometer,
        notes: validated.notes,
      },
    });

    revalidatePath("/work-order");
    revalidatePath(`/work-order/${workOrderId}`);
    revalidatePath("/beranda");
    return { ok: true, message: "Informasi Work Order berhasil diperbarui." };
  } catch (error) {
    return toActionFailure(error);
  }
}
