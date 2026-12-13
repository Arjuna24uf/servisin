"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { GagalSimpanError, ValidasiError, toUserMessage } from "@/domain/errors";
import { authorizeAction } from "@/server/auth/dal";
import { prisma } from "@/server/db";
import {
  validateCustomerInput,
  validateVehicleInput,
  type RawCustomerInput,
  type RawVehicleInput,
} from "./validation";

/** Hasil standar server action untuk form CRUD pelanggan & kendaraan. */
export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string; field?: string };

/**
 * Terjemahkan error unique constraint Prisma (P2002) menjadi ValidasiError yang ramah.
 */
function mapUniqueError(error: unknown): ValidasiError | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return null;
  const target = Array.isArray(error.meta?.target) ? error.meta.target.join(",") : String(error.meta?.target ?? "");
  if (target.includes("phone")) return new ValidasiError("Nomor HP ini sudah terdaftar di pelanggan lain.", "phone");
  if (target.includes("plateKey")) return new ValidasiError("Plat nomor ini sudah terdaftar di sistem.", "plateNumber");
  if (target.includes("vin")) return new ValidasiError("Nomor rangka (VIN) ini sudah terdaftar pada kendaraan lain.", "vin");
  return new ValidasiError("Data duplikat terdeteksi. Periksa kembali isian kamu.");
}

/**
 * Bungkus error server action agar aman dikirim ke UI (ketentuan try/catch).
 */
function handleActionError(error: unknown): ActionResult<never> {
  const mapped = mapUniqueError(error);
  const resolved = mapped ?? error;
  if (resolved instanceof ValidasiError) {
    return { ok: false, message: resolved.message, field: resolved.field };
  }
  if (resolved instanceof GagalSimpanError) {
    return { ok: false, message: resolved.message };
  }
  return { ok: false, message: toUserMessage(resolved) };
}

/**
 * Tambah data pelanggan baru (validasi Regex di server + cek role).
 */
export async function createCustomerAction(raw: RawCustomerInput): Promise<ActionResult<{ id: string }>> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    const data = validateCustomerInput(raw);
    const created = await prisma.customer.create({
      data,
      select: { id: true, name: true },
    });
    revalidatePath("/pelanggan");
    revalidatePath("/beranda");
    return { ok: true, message: `Pelanggan ${created.name} berhasil ditambahkan.`, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Ubah data pelanggan yang sudah ada.
 */
export async function updateCustomerAction(customerId: string, raw: RawCustomerInput): Promise<ActionResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    if (!customerId.trim()) throw new ValidasiError("ID pelanggan tidak valid.");
    const data = validateCustomerInput(raw);
    const updated = await prisma.customer.update({
      where: { id: customerId },
      data,
      select: { name: true },
    });
    revalidatePath("/pelanggan");
    revalidatePath("/beranda");
    return { ok: true, message: `Data pelanggan ${updated.name} berhasil diperbarui.` };
  } catch (error) {
    return handleActionError(error);
  }
}

export type RegisterVehiclePayload =
  | { mode: "existing"; customerId: string; vehicle: RawVehicleInput }
  | { mode: "new"; customer: RawCustomerInput; vehicle: RawVehicleInput };

/**
 * Catat Mobil Masuk: tambahkan kendaraan untuk pelanggan lama, atau buat
 * pelanggan baru + kendaraan sekaligus secara atomik dalam satu transaksi DB.
 */
export async function registerVehicleAction(payload: RegisterVehiclePayload): Promise<ActionResult<{ vehicleId: string }>> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    const vehicleData = validateVehicleInput(payload.vehicle);

    const created = await prisma.$transaction(async (tx) => {
      let customerId: string;
      if (payload.mode === "new") {
        const customerData = validateCustomerInput(payload.customer);
        const customer = await tx.customer.create({ data: customerData, select: { id: true } });
        customerId = customer.id;
      } else {
        if (!payload.customerId.trim()) {
          throw new ValidasiError("Pilih pemilik kendaraan terlebih dahulu.", "customerId");
        }
        const exists = await tx.customer.findUnique({ where: { id: payload.customerId }, select: { id: true } });
        if (!exists) throw new ValidasiError("Pemilik kendaraan tidak ditemukan.", "customerId");
        customerId = exists.id;
      }

      return tx.vehicle.create({
        data: { ...vehicleData, customerId },
        select: { id: true, plateNumber: true },
      });
    });

    revalidatePath("/pelanggan");
    revalidatePath("/beranda");
    return { ok: true, message: `Mobil ${created.plateNumber} berhasil dicatat.`, data: { vehicleId: created.id } };
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Ubah data kendaraan dari halaman Detail Kendaraan (validasi Regex plat & VIN di server).
 */
export async function updateVehicleAction(vehicleId: string, raw: RawVehicleInput): Promise<ActionResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    if (!vehicleId.trim()) throw new ValidasiError("ID kendaraan tidak valid.");
    const data = validateVehicleInput(raw);
    const updated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data,
      select: { plateNumber: true },
    });
    revalidatePath("/pelanggan");
    revalidatePath(`/pelanggan/kendaraan/${vehicleId}`);
    revalidatePath("/beranda");
    return { ok: true, message: `Data kendaraan ${updated.plateNumber} berhasil diperbarui.` };
  } catch (error) {
    return handleActionError(error);
  }
}
