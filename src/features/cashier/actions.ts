"use server";

/**
 * Server actions modul Kasir / Transaksi (Phase 5).
 *
 * Aturan bisnis wajib (docs/ACCEPTANCE.md & CLAUDE.md):
 * - Satu `prisma.$transaction` untuk pembayaran, potong stok bersyarat, catat mutasi, dan pengingat servis.
 * - Bayar dobel ditolak dengan `SudahLunasError`.
 * - Uang tunai kurang ditolak dengan `UangKurangError`.
 * - Stok tidak cukup ditolak dengan `StokTidakCukupError` (seluruh transaksi rollback, stok tidak berubah).
 * - Voucher divalidasi Regex + masa berlaku + syarat minimum (`VoucherTidakBerlakuError`).
 */

import { revalidatePath } from "next/cache";
import { formatDocumentCode } from "@/domain/codes";
import { addDays, wibDayRange } from "@/domain/dates";
import {
  AppError,
  GagalSimpanError,
  StokTidakCukupError,
  SudahLunasError,
  ValidasiError,
  toUserMessage,
} from "@/domain/errors";
import {
  calculateChange,
  calculateSubtotal,
  calculateTotal,
  parseRupiahInput,
} from "@/domain/money";
import { authorizeAction } from "@/server/auth/dal";
import { prisma } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import {
  evaluateVoucher,
  normalizeDirectCartItems,
  validatePaymentMethod,
  validateVoucherCodeInput,
  type DirectCartItemInput,
} from "./validation";

export type CashierPaymentResult =
  | { ok: true; transactionId: string; invoiceNumber: string; message: string }
  | { ok: false; message: string; code?: string; field?: string };

export type VoucherCheckResult =
  | {
      ok: true;
      voucher: {
        code: string;
        discountType: "NOMINAL" | "PERSEN";
        discountValue: number;
        maxDiscount: number | null;
        minTransaction: number;
        discountAmount: number;
      };
    }
  | { ok: false; message: string; code?: string };

/**
 * Konversi error tak terduga atau AppError menjadi respons terstruktur.
 */
function toCashierFailure(error: unknown): { ok: false; message: string; code?: string; field?: string } {
  if (error instanceof AppError) {
    return {
      ok: false,
      message: error.message,
      code: error.code,
      field: error instanceof ValidasiError ? error.field : undefined,
    };
  }
  console.error("[cashier-action]", error);
  return { ok: false, message: toUserMessage(new GagalSimpanError()), code: "GAGAL_SIMPAN" };
}

/**
 * Hasilkan nomor nota harian unik `INV-YYYYMMDD-NNN` di dalam transaksi Prisma.
 */
async function generateInvoiceNumber(tx: Prisma.TransactionClient, now: Date): Promise<string> {
  const { start, end } = wibDayRange(now);
  const existingToday = await tx.transaction.findMany({
    where: { createdAt: { gte: start, lt: end } },
    select: { invoiceNumber: true },
  });

  let maxSeq = 0;
  for (const row of existingToday) {
    const suffix = Number(row.invoiceNumber.slice(-3));
    if (Number.isInteger(suffix) && suffix > maxSeq) {
      maxSeq = suffix;
    }
  }
  return formatDocumentCode("INV", now, maxSeq + 1);
}

/**
 * Potong stok sparepart secara atomik dan non-negatif dalam transaksi Prisma.
 * Mengembalikan peta sparepartId -> stockAfter untuk pencatatan InventoryMovement.
 *
 * @throws StokTidakCukupError bila stok gudang lebih kecil dari jumlah yang dibutuhkan
 */
async function deductSparepartsAtomically(
  tx: Prisma.TransactionClient,
  quantities: ReadonlyMap<string, { name: string; quantity: number }>,
): Promise<Map<string, number>> {
  const afterMap = new Map<string, number>();

  for (const [sparepartId, req] of quantities.entries()) {
    const updated = await tx.sparepart.updateMany({
      where: {
        id: sparepartId,
        stock: { gte: req.quantity },
      },
      data: {
        stock: { decrement: req.quantity },
      },
    });

    if (updated.count === 0) {
      const current = await tx.sparepart.findUnique({
        where: { id: sparepartId },
        select: { name: true, stock: true },
      });
      throw new StokTidakCukupError(current?.name ?? req.name, current?.stock ?? 0);
    }

    const refreshed = await tx.sparepart.findUnique({
      where: { id: sparepartId },
      select: { stock: true },
    });
    afterMap.set(sparepartId, refreshed?.stock ?? 0);
  }

  return afterMap;
}

/**
 * Validasi kode voucher secara langsung di server (Regex + status + tanggal + minimum transaksi).
 */
export async function checkVoucherAction(codeRaw: string, subtotal: number): Promise<VoucherCheckResult> {
  try {
    await authorizeAction("ADMIN", "KASIR");
    const code = validateVoucherCodeInput(codeRaw);
    if (!code) {
      return { ok: false, message: "Masukkan kode voucher terlebih dahulu.", code: "VALIDASI" };
    }
    if (!Number.isInteger(subtotal) || subtotal <= 0) {
      return { ok: false, message: "Pilih item transaksi sebelum memakai voucher.", code: "VALIDASI" };
    }

    const voucher = await prisma.voucher.findUnique({
      where: { code },
    });
    const discountAmount = evaluateVoucher(voucher, subtotal, new Date());

    return {
      ok: true,
      voucher: {
        code: voucher!.code,
        discountType: voucher!.discountType,
        discountValue: voucher!.discountValue,
        maxDiscount: voucher!.maxDiscount,
        minTransaction: voucher!.minTransaction,
        discountAmount,
      },
    };
  } catch (error) {
    return toCashierFailure(error);
  }
}

/**
 * Proses pembayaran Work Order secara atomik (bayar -> potong stok -> mutasi -> status LUNAS -> pengingat servis).
 */
export async function processWorkOrderPaymentAction(payload: {
  workOrderId: string;
  paymentMethod: string;
  amountReceived?: string;
  voucherCode?: string;
  reference?: string;
}): Promise<CashierPaymentResult> {
  try {
    const user = await authorizeAction("ADMIN", "KASIR");
    const workOrderId = payload.workOrderId.trim();
    if (!workOrderId) {
      throw new ValidasiError("Pilih Work Order yang akan dibayar.", "workOrderId");
    }

    const method = validatePaymentMethod(payload.paymentMethod);
    const voucherCode = validateVoucherCodeInput(payload.voucherCode);
    const parsedCash = method === "TUNAI" ? parseRupiahInput(payload.amountReceived ?? "") : 0;
    const reference = payload.reference?.trim() ? payload.reference.trim().slice(0, 64) : null;

    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          vehicle: { include: { customer: true } },
          items: { orderBy: { id: "asc" } },
          transaction: { select: { id: true } },
        },
      });

      if (!wo) {
        throw new ValidasiError("Work Order tidak ditemukan.", "workOrderId");
      }
      if (wo.paymentStatus === "LUNAS" || wo.transaction) {
        throw new SudahLunasError();
      }
      if (wo.workStatus !== "SELESAI") {
        throw new ValidasiError("Hanya Work Order berstatus Selesai yang dapat dibayar di kasir.");
      }
      if (wo.items.length === 0) {
        throw new ValidasiError("Work Order belum memiliki item pekerjaan atau sparepart.");
      }

      const subtotal = calculateSubtotal(wo.items.map((item) => ({ quantity: item.quantity, unitPrice: item.unitPrice })));

      let voucherId: string | null = null;
      let discount = 0;
      if (voucherCode) {
        const voucher = await tx.voucher.findUnique({ where: { code: voucherCode } });
        discount = evaluateVoucher(voucher, subtotal, now);
        voucherId = voucher!.id;
      }

      const total = calculateTotal(subtotal, discount);
      const amountReceived = method === "TUNAI" ? parsedCash : total;
      const change = method === "TUNAI" ? calculateChange(total, amountReceived) : 0;

      // Kunci status pembayaran lebih dulu (anti race-condition bayar dobel)
      const locked = await tx.workOrder.updateMany({
        where: { id: wo.id, paymentStatus: "BELUM_BAYAR" },
        data: { paymentStatus: "LUNAS" },
      });
      if (locked.count === 0) {
        throw new SudahLunasError();
      }

      // Kumpulkan kebutuhan sparepart lalu potong stok secara bersyarat
      const partQuantities = new Map<string, { name: string; quantity: number }>();
      for (const item of wo.items) {
        if (item.type === "SPAREPART" && item.sparepartId) {
          const prev = partQuantities.get(item.sparepartId);
          partQuantities.set(item.sparepartId, {
            name: item.name,
            quantity: (prev?.quantity ?? 0) + item.quantity,
          });
        }
      }
      const stockAfterMap = await deductSparepartsAtomically(tx, partQuantities);

      const invoiceNumber = await generateInvoiceNumber(tx, now);
      const createdTx = await tx.transaction.create({
        data: {
          invoiceNumber,
          workOrderId: wo.id,
          customerId: wo.vehicle.customerId,
          cashierId: user.id,
          voucherId,
          subtotal,
          discount,
          total,
          createdAt: now,
          items: {
            create: wo.items.map((item) => ({
              type: item.type,
              serviceId: item.serviceId,
              sparepartId: item.sparepartId,
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              subtotal: item.subtotal,
            })),
          },
          payment: {
            create: {
              method,
              amountReceived,
              change,
              reference: method === "TUNAI" ? null : (reference ?? `${method}-${invoiceNumber.slice(-12)}`),
              paidAt: now,
            },
          },
        },
        select: { id: true, invoiceNumber: true },
      });

      // Catat mutasi stok keluar
      for (const [sparepartId, req] of partQuantities.entries()) {
        await tx.inventoryMovement.create({
          data: {
            sparepartId,
            type: "PEMAKAIAN_WO",
            quantity: -req.quantity,
            stockAfter: stockAfterMap.get(sparepartId) ?? 0,
            reference: invoiceNumber,
            description: `Pemakaian Work Order ${wo.code}`,
            userId: user.id,
            createdAt: now,
          },
        });
      }

      // Buat pengingat servis berikutnya (+5.000 km atau +90 hari)
      await tx.serviceReminder.create({
        data: {
          vehicleId: wo.vehicleId,
          sourceWorkOrder: wo.code,
          nextOdometer: wo.odometer + 5_000,
          nextDate: addDays(now, 90),
          createdAt: now,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "BAYAR_WO",
          entity: "Transaction",
          entityId: createdTx.id,
          detail: { invoiceNumber, workOrderCode: wo.code, method, total },
        },
      });

      return {
        transactionId: createdTx.id,
        invoiceNumber: createdTx.invoiceNumber,
        vehicleId: wo.vehicleId,
      };
    });

    revalidatePath("/kasir");
    revalidatePath("/beranda");
    revalidatePath("/work-order");
    revalidatePath(`/work-order/${workOrderId}`);
    revalidatePath("/gudang");
    revalidatePath(`/pelanggan/kendaraan/${result.vehicleId}`);

    return {
      ok: true,
      transactionId: result.transactionId,
      invoiceNumber: result.invoiceNumber,
      message: `Pembayaran ${result.invoiceNumber} berhasil diselesaikan.`,
    };
  } catch (error) {
    return toCashierFailure(error);
  }
}

/**
 * Proses transaksi penjualan sparepart langsung tanpa Work Order secara atomik.
 */
export async function processDirectSaleAction(payload: {
  items: DirectCartItemInput[];
  customerId?: string | null;
  paymentMethod: string;
  amountReceived?: string;
  voucherCode?: string;
  reference?: string;
}): Promise<CashierPaymentResult> {
  try {
    const user = await authorizeAction("ADMIN", "KASIR");
    const cartItems = normalizeDirectCartItems(payload.items);
    const method = validatePaymentMethod(payload.paymentMethod);
    const voucherCode = validateVoucherCodeInput(payload.voucherCode);
    const parsedCash = method === "TUNAI" ? parseRupiahInput(payload.amountReceived ?? "") : 0;
    const reference = payload.reference?.trim() ? payload.reference.trim().slice(0, 64) : null;
    const customerId = payload.customerId?.trim() || null;

    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      if (customerId) {
        const customerExists = await tx.customer.findUnique({ where: { id: customerId }, select: { id: true } });
        if (!customerExists) throw new ValidasiError("Pelanggan yang dipilih tidak ditemukan.", "customerId");
      }

      const partIds = cartItems.map((item) => item.sparepartId);
      const parts = await tx.sparepart.findMany({
        where: { id: { in: partIds }, isActive: true },
        select: { id: true, name: true, sellingPrice: true, stock: true },
      });
      const partMap = new Map(parts.map((part) => [part.id, part]));

      const lineItems: Array<{
        sparepartId: string;
        name: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
      }> = [];
      const partQuantities = new Map<string, { name: string; quantity: number }>();

      for (const req of cartItems) {
        const part = partMap.get(req.sparepartId);
        if (!part) throw new ValidasiError("Ada sparepart di keranjang yang tidak tersedia.", "items");
        lineItems.push({
          sparepartId: part.id,
          name: part.name,
          quantity: req.quantity,
          unitPrice: part.sellingPrice,
          subtotal: part.sellingPrice * req.quantity,
        });
        partQuantities.set(part.id, { name: part.name, quantity: req.quantity });
      }

      const subtotal = calculateSubtotal(lineItems);

      let voucherId: string | null = null;
      let discount = 0;
      if (voucherCode) {
        const voucher = await tx.voucher.findUnique({ where: { code: voucherCode } });
        discount = evaluateVoucher(voucher, subtotal, now);
        voucherId = voucher!.id;
      }

      const total = calculateTotal(subtotal, discount);
      const amountReceived = method === "TUNAI" ? parsedCash : total;
      const change = method === "TUNAI" ? calculateChange(total, amountReceived) : 0;

      // Potong stok secara atomik & non-negatif
      const stockAfterMap = await deductSparepartsAtomically(tx, partQuantities);

      const invoiceNumber = await generateInvoiceNumber(tx, now);
      const createdTx = await tx.transaction.create({
        data: {
          invoiceNumber,
          workOrderId: null,
          customerId,
          cashierId: user.id,
          voucherId,
          subtotal,
          discount,
          total,
          createdAt: now,
          items: {
            create: lineItems.map((item) => ({
              type: "SPAREPART",
              sparepartId: item.sparepartId,
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              subtotal: item.subtotal,
            })),
          },
          payment: {
            create: {
              method,
              amountReceived,
              change,
              reference: method === "TUNAI" ? null : (reference ?? `${method}-${invoiceNumber.slice(-12)}`),
              paidAt: now,
            },
          },
        },
        select: { id: true, invoiceNumber: true },
      });

      for (const [sparepartId, req] of partQuantities.entries()) {
        await tx.inventoryMovement.create({
          data: {
            sparepartId,
            type: "PENJUALAN",
            quantity: -req.quantity,
            stockAfter: stockAfterMap.get(sparepartId) ?? 0,
            reference: invoiceNumber,
            description: "Penjualan sparepart langsung di kasir",
            userId: user.id,
            createdAt: now,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PENJUALAN_LANGSUNG",
          entity: "Transaction",
          entityId: createdTx.id,
          detail: { invoiceNumber, method, total, itemCount: lineItems.length },
        },
      });

      return { transactionId: createdTx.id, invoiceNumber: createdTx.invoiceNumber };
    });

    revalidatePath("/kasir");
    revalidatePath("/beranda");
    revalidatePath("/gudang");

    return {
      ok: true,
      transactionId: result.transactionId,
      invoiceNumber: result.invoiceNumber,
      message: `Penjualan ${result.invoiceNumber} berhasil diselesaikan.`,
    };
  } catch (error) {
    return toCashierFailure(error);
  }
}
