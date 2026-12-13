import "server-only";

import { sortBy } from "@/domain/sorting/bubbleSort";
import { toKanbanColumn, type KanbanColumn, type PaymentStatus, type WorkStatus } from "@/domain/work-order/status";
import { toSearchTerms } from "@/features/customers/search";
import { prisma } from "@/server/db";

/** Satu kartu Work Order pada Papan Kanban. */
export type KanbanWorkOrderCard = {
  id: string;
  code: string;
  column: KanbanColumn;
  workStatus: WorkStatus;
  paymentStatus: PaymentStatus;
  plateNumber: string;
  vehicleName: string;
  customerName: string;
  mechanicId: string | null;
  mechanicName: string | null;
  summary: string;
  estimatedTotal: number;
  createdAt: Date;
};

/** Opsi dropdown kendaraan saat membuat WO baru. */
export type VehicleSelectOption = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  lastOdometer: number;
  ownerName: string;
};

/** Opsi mekanik aktif. */
export type MechanicOption = {
  id: string;
  name: string;
};

/** Opsi katalog jasa & sparepart untuk modal tambah item WO. */
export type CatalogOptions = {
  services: { id: string; code: string; name: string; price: number }[];
  spareparts: { id: string; code: string; name: string; stock: number; unit: string; sellingPrice: number }[];
};

/** Data lengkap halaman Papan Kanban Work Order. */
export type WorkOrderBoardData = {
  isDemo: boolean;
  cards: KanbanWorkOrderCard[];
  mechanics: MechanicOption[];
  vehicles: VehicleSelectOption[];
  catalog: CatalogOptions;
};

/** Satu item pekerjaan pada halaman Detail Work Order. */
export type WorkOrderItemRow = {
  id: string;
  type: "JASA" | "SPAREPART";
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  sparepartId: string | null;
};

/** Satu entri riwayat status WO. */
export type WorkOrderHistoryRow = {
  id: string;
  fromStatus: WorkStatus | null;
  toStatus: WorkStatus;
  note: string | null;
  changedByName: string;
  changedAt: Date;
};

/** Data lengkap halaman Detail Work Order (Model A panel atas-kanan). */
export type WorkOrderDetailData = {
  id: string;
  code: string;
  createdAt: Date;
  odometer: number;
  complaint: string;
  workStatus: WorkStatus;
  paymentStatus: PaymentStatus;
  column: KanbanColumn | "DIBATALKAN";
  approvalStatus: "MENUNGGU" | "DISETUJUI" | "DITOLAK";
  approvalAt: Date | null;
  approvalNote: string | null;
  cancelReason: string | null;
  estimatedTotal: number;
  transactionId: string | null;
  notes: string | null;
  vehicle: {
    id: string;
    plateNumber: string;
    brand: string;
    model: string;
    year: number;
    lastOdometer: number;
  };
  customer: {
    id: string;
    name: string;
    phone: string;
  };
  mechanic: MechanicOption | null;
  items: WorkOrderItemRow[];
  statusHistory: WorkOrderHistoryRow[];
  mechanics: MechanicOption[];
  catalog: CatalogOptions;
};

/**
 * Ambil katalog jasa & sparepart aktif (diurutkan dengan Bubble Sort) untuk tambah item WO.
 */
async function getCatalogOptions(): Promise<CatalogOptions> {
  const [services, spareparts] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, price: true },
    }),
    prisma.sparepart.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, stock: true, unit: true, sellingPrice: true },
    }),
  ]);
  return {
    services: sortBy(services, (item) => item.name, "asc"),
    spareparts: sortBy(spareparts, (item) => item.name, "asc"),
  };
}

/**
 * Ambil seluruh data Papan Kanban Work Order dengan filter pencarian & mekanik opsional.
 * Pengurutan kartu dilakukan dengan Bubble Sort (ketentuan tugas).
 */
export async function getWorkOrderBoardData(filters?: { query?: string; mechanicId?: string }): Promise<WorkOrderBoardData> {
  const query = (filters?.query ?? "").trim();
  const mechanicId = (filters?.mechanicId ?? "").trim();

  const [setting, orders, mechanics, vehicles, catalog] = await Promise.all([
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
    prisma.workOrder.findMany({
      where: {
        workStatus: { not: "DIBATALKAN" },
        ...(mechanicId ? { mechanicId } : {}),
      },
      select: {
        id: true,
        code: true,
        workStatus: true,
        paymentStatus: true,
        complaint: true,
        estimatedTotal: true,
        createdAt: true,
        mechanicId: true,
        mechanic: { select: { name: true } },
        vehicle: {
          select: {
            plateNumber: true,
            plateKey: true,
            brand: true,
            model: true,
            customer: { select: { name: true, phone: true } },
          },
        },
        items: { select: { type: true, name: true, subtotal: true } },
        transaction: { select: { id: true, total: true } },
      },
    }),
    prisma.mechanic.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    prisma.vehicle.findMany({
      select: {
        id: true,
        plateNumber: true,
        brand: true,
        model: true,
        lastOdometer: true,
        customer: { select: { name: true } },
      },
    }),
    getCatalogOptions(),
  ]);

  const terms = query ? toSearchTerms(query) : null;
  const filtered = orders.filter((wo) => {
    if (!terms) return true;
    const textLower = terms.text.toLowerCase();
    return (
      wo.code.toLowerCase().includes(textLower) ||
      wo.vehicle.plateKey.includes(terms.plateKey) ||
      `${wo.vehicle.brand} ${wo.vehicle.model}`.toLowerCase().includes(textLower) ||
      wo.vehicle.customer.name.toLowerCase().includes(textLower) ||
      wo.complaint.toLowerCase().includes(textLower)
    );
  });

  // Batasi kolom LUNAS ke 12 WO terbaru agar papan tetap ringan & cepat dipantau.
  const sorted = sortBy(filtered, (wo) => wo.createdAt, "desc");
  let paidCount = 0;
  const cards: KanbanWorkOrderCard[] = [];

  for (const wo of sorted) {
    const column = toKanbanColumn(wo.workStatus, wo.paymentStatus);
    if (!column) continue;
    if (column === "LUNAS") {
      if (paidCount >= 12) continue;
      paidCount += 1;
    }
    const jasaNames = wo.items.filter((item) => item.type === "JASA").map((item) => item.name);
    const itemsSum = wo.items.reduce((acc, item) => acc + item.subtotal, 0);
    cards.push({
      id: wo.id,
      code: wo.code,
      column,
      workStatus: wo.workStatus,
      paymentStatus: wo.paymentStatus,
      plateNumber: wo.vehicle.plateNumber,
      vehicleName: `${wo.vehicle.brand} ${wo.vehicle.model}`,
      customerName: wo.vehicle.customer.name,
      mechanicId: wo.mechanicId,
      mechanicName: wo.mechanic?.name ?? null,
      summary: jasaNames.length > 0 ? jasaNames.join(", ") : wo.complaint,
      estimatedTotal: wo.transaction?.total ?? (itemsSum > 0 ? itemsSum : wo.estimatedTotal),
      createdAt: wo.createdAt,
    });
  }

  return {
    isDemo: setting?.demoData ?? false,
    cards,
    mechanics: sortBy(mechanics, (m) => m.name, "asc"),
    vehicles: sortBy(
      vehicles.map((v) => ({
        id: v.id,
        plateNumber: v.plateNumber,
        brand: v.brand,
        model: v.model,
        lastOdometer: v.lastOdometer,
        ownerName: v.customer.name,
      })),
      (v) => v.plateNumber,
      "asc",
    ),
    catalog,
  };
}

/**
 * Ambil detail lengkap satu Work Order beserta item, riwayat status, dan opsi edit.
 */
export async function getWorkOrderDetail(workOrderId: string): Promise<WorkOrderDetailData | null> {
  const [wo, mechanics, catalog] = await Promise.all([
    prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: {
        id: true,
        code: true,
        createdAt: true,
        odometer: true,
        complaint: true,
        workStatus: true,
        paymentStatus: true,
        approvalStatus: true,
        approvalAt: true,
        approvalNote: true,
        cancelReason: true,
        estimatedTotal: true,
        notes: true,
        vehicle: {
          select: {
            id: true,
            plateNumber: true,
            brand: true,
            model: true,
            year: true,
            lastOdometer: true,
            customer: { select: { id: true, name: true, phone: true } },
          },
        },
        mechanic: { select: { id: true, name: true } },
        items: {
          select: { id: true, type: true, name: true, quantity: true, unitPrice: true, subtotal: true, sparepartId: true },
        },
        statusHistory: {
          orderBy: { changedAt: "desc" },
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            note: true,
            changedAt: true,
            changedBy: { select: { name: true } },
          },
        },
        transaction: { select: { id: true, total: true } },
      },
    }),
    prisma.mechanic.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    getCatalogOptions(),
  ]);

  if (!wo) return null;

  const itemsTotal = wo.items.reduce((acc, item) => acc + item.subtotal, 0);
  const column = wo.workStatus === "DIBATALKAN" ? "DIBATALKAN" : (toKanbanColumn(wo.workStatus, wo.paymentStatus) ?? "ANTRE");

  return {
    id: wo.id,
    code: wo.code,
    createdAt: wo.createdAt,
    odometer: wo.odometer,
    complaint: wo.complaint,
    workStatus: wo.workStatus,
    paymentStatus: wo.paymentStatus,
    column,
    approvalStatus: wo.approvalStatus,
    approvalAt: wo.approvalAt,
    approvalNote: wo.approvalNote,
    cancelReason: wo.cancelReason,
    estimatedTotal: wo.transaction?.total ?? (itemsTotal > 0 ? itemsTotal : wo.estimatedTotal),
    transactionId: wo.transaction?.id ?? null,
    notes: wo.notes,
    vehicle: {
      id: wo.vehicle.id,
      plateNumber: wo.vehicle.plateNumber,
      brand: wo.vehicle.brand,
      model: wo.vehicle.model,
      year: wo.vehicle.year,
      lastOdometer: wo.vehicle.lastOdometer,
    },
    customer: wo.vehicle.customer,
    mechanic: wo.mechanic,
    items: wo.items,
    statusHistory: wo.statusHistory.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      note: h.note,
      changedByName: h.changedBy.name,
      changedAt: h.changedAt,
    })),
    mechanics: sortBy(mechanics, (m) => m.name, "asc"),
    catalog,
  };
}
