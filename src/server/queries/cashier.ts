/**
 * Query server untuk modul Kasir / Transaksi dan Nota Transaksi (Phase 5).
 * Pengurutan daftar sparepart memakai bubble sort manual sesuai ketentuan proyek.
 */

import { formatDayMonthYear, formatTime } from "@/domain/dates";
import { sortBy } from "@/domain/sorting/bubbleSort";
import { formatPhoneNumber } from "@/domain/validation";
import { prisma } from "@/server/db";

export type PayableWorkOrderItem = {
  id: string;
  type: "JASA" | "SPAREPART";
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  sparepartId: string | null;
  availableStock: number | null;
};

export type PayableWorkOrder = {
  id: string;
  code: string;
  plateNumber: string;
  vehicleLabel: string;
  odometer: number;
  customerName: string;
  customerPhone: string;
  mechanicName: string | null;
  complaint: string;
  createdAtLabel: string;
  subtotal: number;
  items: PayableWorkOrderItem[];
};

export type CashierSparepartOption = {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  sellingPrice: number;
};

export type CashierCustomerOption = {
  id: string;
  name: string;
  phone: string;
};

export type ActiveVoucherHint = {
  code: string;
  discountType: "NOMINAL" | "PERSEN";
  discountValue: number;
  maxDiscount: number | null;
  minTransaction: number;
};

export type RecentTransactionRow = {
  id: string;
  invoiceNumber: string;
  workOrderCode: string | null;
  plateNumber: string | null;
  customerName: string;
  method: "TUNAI" | "TRANSFER" | "QRIS";
  total: number;
  createdAtLabel: string;
};

export type CashierWorkspaceData = {
  demoData: boolean;
  preselectedWoId: string | null;
  payableWorkOrders: PayableWorkOrder[];
  spareparts: CashierSparepartOption[];
  customers: CashierCustomerOption[];
  activeVouchers: ActiveVoucherHint[];
  recentTransactions: RecentTransactionRow[];
};

export type TransactionReceiptData = {
  id: string;
  invoiceNumber: string;
  createdAtLabel: string;
  workshop: {
    name: string;
    address: string;
    phone: string;
    phoneFormatted: string;
  };
  workOrder: {
    id: string;
    code: string;
    plateNumber: string;
    vehicleLabel: string;
    odometer: number;
    mechanicName: string | null;
  } | null;
  customer: {
    name: string;
    phone: string | null;
  } | null;
  cashierName: string;
  voucherCode: string | null;
  voucherLabel: string | null;
  subtotal: number;
  discount: number;
  total: number;
  payment: {
    method: "TUNAI" | "TRANSFER" | "QRIS";
    methodLabel: string;
    amountReceived: number;
    change: number;
    reference: string | null;
    paidAtLabel: string;
  };
  items: Array<{
    id: string;
    type: "JASA" | "SPAREPART";
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
  nextServiceReminder: {
    nextOdometer: number | null;
    nextDateLabel: string | null;
    summaryText: string;
  } | null;
};

const METHOD_LABEL: Record<"TUNAI" | "TRANSFER" | "QRIS", string> = {
  TUNAI: "Tunai",
  TRANSFER: "Transfer Bank",
  QRIS: "QRIS",
};

/**
 * Ambil seluruh data ruang kerja Kasir: WO siap bayar, katalog sparepart, pelanggan, voucher aktif, dan riwayat nota.
 */
export async function getCashierWorkspaceData(preselectedWoId?: string): Promise<CashierWorkspaceData> {
  const now = new Date();
  const [workshop, workOrders, rawParts, rawCustomers, vouchers, recentTxs] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
    prisma.workOrder.findMany({
      where: { workStatus: "SELESAI", paymentStatus: "BELUM_BAYAR" },
      orderBy: { createdAt: "desc" },
      include: {
        vehicle: { include: { customer: true } },
        mechanic: { select: { name: true } },
        items: {
          orderBy: { id: "asc" },
          include: { sparepart: { select: { stock: true } } },
        },
      },
    }),
    prisma.sparepart.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, category: true, unit: true, stock: true, sellingPrice: true },
    }),
    prisma.customer.findMany({
      select: { id: true, name: true, phone: true },
    }),
    prisma.voucher.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validUntil: { gte: now },
      },
      orderBy: { code: "asc" },
      select: { code: true, discountType: true, discountValue: true, maxDiscount: true, minTransaction: true },
    }),
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        workOrder: { select: { code: true, vehicle: { select: { plateNumber: true } } } },
        customer: { select: { name: true } },
        payment: { select: { method: true } },
      },
    }),
  ]);

  const payableWorkOrders: PayableWorkOrder[] = workOrders.map((wo) => {
    const items: PayableWorkOrderItem[] = wo.items.map((item) => ({
      id: item.id,
      type: item.type,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
      sparepartId: item.sparepartId,
      availableStock: item.sparepart?.stock ?? null,
    }));
    const subtotal = items.reduce((acc, item) => acc + item.subtotal, 0);
    return {
      id: wo.id,
      code: wo.code,
      plateNumber: wo.vehicle.plateNumber,
      vehicleLabel: `${wo.vehicle.brand} ${wo.vehicle.model}`,
      odometer: wo.odometer,
      customerName: wo.vehicle.customer.name,
      customerPhone: wo.vehicle.customer.phone,
      mechanicName: wo.mechanic?.name ?? null,
      complaint: wo.complaint,
      createdAtLabel: `${formatDayMonthYear(wo.createdAt)}, ${formatTime(wo.createdAt)}`,
      subtotal,
      items,
    };
  });

  // Pengurutan manual menggunakan bubble sort
  const spareparts = sortBy(rawParts, (part) => part.name, "asc");
  const customers = sortBy(rawCustomers, (cust) => cust.name, "asc");

  const recentTransactions: RecentTransactionRow[] = recentTxs.map((tx) => ({
    id: tx.id,
    invoiceNumber: tx.invoiceNumber,
    workOrderCode: tx.workOrder?.code ?? null,
    plateNumber: tx.workOrder?.vehicle.plateNumber ?? null,
    customerName: tx.customer?.name ?? "Pembeli Langsung",
    method: tx.payment?.method ?? "TUNAI",
    total: tx.total,
    createdAtLabel: `${formatDayMonthYear(tx.createdAt)}, ${formatTime(tx.createdAt)}`,
  }));

  const validPreselect = preselectedWoId && payableWorkOrders.some((wo) => wo.id === preselectedWoId) ? preselectedWoId : null;

  return {
    demoData: workshop?.demoData ?? false,
    preselectedWoId: validPreselect,
    payableWorkOrders,
    spareparts,
    customers,
    activeVouchers: vouchers,
    recentTransactions,
  };
}

/**
 * Ambil detail lengkap Nota Transaksi untuk tampilan 80mm, cetak, PDF, dan WhatsApp.
 */
export async function getTransactionReceiptData(transactionId: string): Promise<TransactionReceiptData | null> {
  const [tx, workshop] = await Promise.all([
    prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        workOrder: {
          include: {
            vehicle: { include: { customer: true } },
            mechanic: { select: { name: true } },
          },
        },
        customer: { select: { name: true, phone: true } },
        cashier: { select: { name: true } },
        voucher: { select: { code: true, discountType: true, discountValue: true } },
        items: { orderBy: { id: "asc" } },
        payment: true,
      },
    }),
    prisma.workshopSetting.findUnique({ where: { id: 1 } }),
  ]);

  if (!tx || !tx.payment) return null;

  let nextServiceReminder: TransactionReceiptData["nextServiceReminder"] = null;
  if (tx.workOrder) {
    const reminder = await prisma.serviceReminder.findFirst({
      where: { sourceWorkOrder: tx.workOrder.code },
      orderBy: { createdAt: "desc" },
    });
    if (reminder) {
      const kmPart = reminder.nextOdometer != null ? `${reminder.nextOdometer.toLocaleString("id-ID")} km` : null;
      const datePart = reminder.nextDate ? formatDayMonthYear(reminder.nextDate) : null;
      nextServiceReminder = {
        nextOdometer: reminder.nextOdometer,
        nextDateLabel: datePart,
        summaryText:
          kmPart && datePart
            ? `± 5.000 km (${kmPart}) atau 3 bulan (${datePart})`
            : kmPart
              ? `KM ${kmPart}`
              : datePart
                ? datePart
                : "± 5.000 km atau 3 bulan",
      };
    }
  }

  const resolvedCustomer = tx.customer ?? tx.workOrder?.vehicle.customer ?? null;
  const voucherLabel = tx.voucher
    ? tx.voucher.discountType === "PERSEN"
      ? `${tx.voucher.code} (${tx.voucher.discountValue}%)`
      : tx.voucher.code
    : null;

  return {
    id: tx.id,
    invoiceNumber: tx.invoiceNumber,
    createdAtLabel: `${formatDayMonthYear(tx.createdAt)}, ${formatTime(tx.createdAt)}`,
    workshop: {
      name: workshop?.name ?? "SERVISIN Bengkel Mobil",
      address: workshop?.address ?? "Jl. Raya Bengkel Modern No. 26",
      phone: workshop?.phone ?? "081234567890",
      phoneFormatted: formatPhoneNumber(workshop?.phone ?? "081234567890"),
    },
    workOrder: tx.workOrder
      ? {
          id: tx.workOrder.id,
          code: tx.workOrder.code,
          plateNumber: tx.workOrder.vehicle.plateNumber,
          vehicleLabel: `${tx.workOrder.vehicle.brand} ${tx.workOrder.vehicle.model}`,
          odometer: tx.workOrder.odometer,
          mechanicName: tx.workOrder.mechanic?.name ?? null,
        }
      : null,
    customer: resolvedCustomer
      ? {
          name: resolvedCustomer.name,
          phone: resolvedCustomer.phone,
        }
      : null,
    cashierName: tx.cashier.name,
    voucherCode: tx.voucher?.code ?? null,
    voucherLabel,
    subtotal: tx.subtotal,
    discount: tx.discount,
    total: tx.total,
    payment: {
      method: tx.payment.method,
      methodLabel: METHOD_LABEL[tx.payment.method],
      amountReceived: tx.payment.amountReceived,
      change: tx.payment.change,
      reference: tx.payment.reference,
      paidAtLabel: `${formatDayMonthYear(tx.payment.paidAt)}, ${formatTime(tx.payment.paidAt)}`,
    },
    items: tx.items.map((item) => ({
      id: item.id,
      type: item.type,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
    nextServiceReminder,
  };
}
