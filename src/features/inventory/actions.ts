"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { StokTidakCukupError, ValidasiError, toUserMessage } from "@/domain/errors";
import { authorizeAction } from "@/server/auth/dal";
import { prisma } from "@/server/db";
import {
  validateServiceInput,
  validateSparepartInput,
  validateStockAdjustment,
  type RawServiceInput,
  type RawSparepartInput,
  type StockAdjustmentMode,
} from "./validation";

export type InventoryActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; field?: string };

/**
 * Terjemahkan error unique constraint Prisma (P2002) kode duplikat.
 */
function mapUniqueCodeError(error: unknown): ValidasiError | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return null;
  return new ValidasiError("Kode tersebut sudah digunakan oleh item lain.", "code");
}

/**
 * Tangani semua error server action secara konsisten (try/catch).
 */
function handleInventoryError(error: unknown): InventoryActionResult {
  const mapped = mapUniqueCodeError(error);
  const resolved = mapped ?? error;
  if (resolved instanceof ValidasiError) {
    return { ok: false, message: resolved.message, field: resolved.field };
  }
  return { ok: false, message: toUserMessage(resolved) };
}

/**
 * Tambah sparepart baru (khusus ADMIN). Jika stok awal > 0, otomatis catat
 * mutasi stok `MASUK` di dalam satu transaksi database.
 */
export async function createSparepartAction(raw: RawSparepartInput): Promise<InventoryActionResult> {
  try {
    const user = await authorizeAction("ADMIN");
    const data = validateSparepartInput(raw, true);

    await prisma.$transaction(async (tx) => {
      const created = await tx.sparepart.create({ data, select: { id: true, stock: true } });
      if (created.stock > 0) {
        await tx.inventoryMovement.create({
          data: {
            sparepartId: created.id,
            type: "MASUK",
            quantity: created.stock,
            stockAfter: created.stock,
            reference: data.code,
            description: "Stok awal barang baru",
            userId: user.id,
          },
        });
      }
    });

    revalidatePath("/gudang");
    revalidatePath("/beranda");
    return { ok: true, message: `Sparepart ${data.name} (${data.code}) berhasil ditambahkan.` };
  } catch (error) {
    return handleInventoryError(error);
  }
}

/**
 * Ubah master data sparepart (khusus ADMIN; perubahan stok tetap lewat mutasi stok).
 */
export async function updateSparepartAction(sparepartId: string, raw: RawSparepartInput): Promise<InventoryActionResult> {
  try {
    await authorizeAction("ADMIN");
    const data = validateSparepartInput(raw, false);

    await prisma.sparepart.update({
      where: { id: sparepartId },
      data: {
        code: data.code,
        name: data.name,
        category: data.category,
        unit: data.unit,
        minStock: data.minStock,
        purchasePrice: data.purchasePrice,
        sellingPrice: data.sellingPrice,
      },
    });

    revalidatePath("/gudang");
    revalidatePath("/beranda");
    return { ok: true, message: `Data sparepart ${data.name} berhasil diperbarui.` };
  } catch (error) {
    return handleInventoryError(error);
  }
}

/**
 * Tambah atau sesuaikan stok sparepart secara atomik.
 * Memakai update bersyarat di database sehingga stok tidak pernah negatif.
 */
export async function adjustStockAction(
  sparepartId: string,
  payload: { mode: StockAdjustmentMode; quantity: string | number; note?: string | null; reference?: string | null },
): Promise<InventoryActionResult> {
  try {
    const user = await authorizeAction("ADMIN");

    const summary = await prisma.$transaction(async (tx) => {
      const part = await tx.sparepart.findUnique({
        where: { id: sparepartId },
        select: { id: true, code: true, name: true, stock: true, unit: true },
      });
      if (!part) throw new ValidasiError("Sparepart tidak ditemukan.");

      const { delta, note } = validateStockAdjustment(part.name, part.stock, payload.mode, payload.quantity, payload.note);

      if (delta < 0) {
        // Update bersyarat mencegah race condition stok negatif di DB.
        const updated = await tx.sparepart.updateMany({
          where: { id: part.id, stock: { gte: -delta } },
          data: { stock: { increment: delta } },
        });
        if (updated.count === 0) throw new StokTidakCukupError(part.name, part.stock);
      } else {
        await tx.sparepart.update({
          where: { id: part.id },
          data: { stock: { increment: delta } },
        });
      }

      const fresh = await tx.sparepart.findUniqueOrThrow({ where: { id: part.id }, select: { stock: true } });

      await tx.inventoryMovement.create({
        data: {
          sparepartId: part.id,
          type: payload.mode,
          quantity: delta,
          stockAfter: fresh.stock,
          reference: (payload.reference ?? "").trim() || part.code,
          description: note,
          userId: user.id,
        },
      });

      return `${part.name}: stok kini ${fresh.stock} ${part.unit}`;
    });

    revalidatePath("/gudang");
    revalidatePath("/beranda");
    return { ok: true, message: `Mutasi stok tersimpan (${summary}).` };
  } catch (error) {
    return handleInventoryError(error);
  }
}

/**
 * Tambah katalog jasa servis baru (khusus ADMIN).
 */
export async function createServiceAction(raw: RawServiceInput): Promise<InventoryActionResult> {
  try {
    await authorizeAction("ADMIN");
    const data = validateServiceInput(raw);
    await prisma.service.create({ data });
    revalidatePath("/gudang");
    revalidatePath("/work-order");
    return { ok: true, message: `Jasa ${data.name} (${data.code}) berhasil ditambahkan.` };
  } catch (error) {
    return handleInventoryError(error);
  }
}

/**
 * Ubah katalog jasa servis (khusus ADMIN).
 */
export async function updateServiceAction(serviceId: string, raw: RawServiceInput): Promise<InventoryActionResult> {
  try {
    await authorizeAction("ADMIN");
    const data = validateServiceInput(raw);
    await prisma.service.update({ where: { id: serviceId }, data });
    revalidatePath("/gudang");
    revalidatePath("/work-order");
    return { ok: true, message: `Jasa ${data.name} berhasil diperbarui.` };
  } catch (error) {
    return handleInventoryError(error);
  }
}
