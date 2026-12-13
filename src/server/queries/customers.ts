import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { sortBy, type SortOrder, type SortValue } from "@/domain/sorting/bubbleSort";
import { toKanbanColumn, type KanbanColumn } from "@/domain/work-order/status";
import type { CustomerSortKey, ListParams, VehicleSortKey } from "@/features/customers/listParams";
import { toSearchTerms } from "@/features/customers/search";
import { paginate, type PageResult } from "@/lib/pagination";
import { prisma } from "@/server/db";

/** Satu baris tab Pelanggan. */
export type CustomerRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  vehicleCount: number;
  /** Tanggal WO terakhir (selain yang dibatalkan) dari semua mobilnya. */
  lastServiceAt: Date | null;
};

/** Pilihan pelanggan ringkas untuk form Mobil Masuk. */
export type CustomerOption = {
  id: string;
  name: string;
  phone: string;
};

/** Satu item riwayat servis pada halaman Detail Kendaraan. */
export type VehicleServiceHistoryRow = {
  id: string;
  code: string;
  createdAt: Date;
  odometer: number;
  title: string;
  summary: string;
  totalAmount: number;
  column: KanbanColumn | "DIBATALKAN";
};

/** Data lengkap halaman Detail Kendaraan (Model A). */
export type VehicleDetail = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  vin: string | null;
  lastOdometer: number;
  owner: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    address: string | null;
    otherVehicles: { id: string; plateNumber: string; brand: string; model: string; year: number }[];
  };
  history: VehicleServiceHistoryRow[];
  activeReminder: {
    nextOdometer: number | null;
    nextDate: Date | null;
  } | null;
};

/** Satu baris tab Kendaraan. */
export type VehicleRow = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  lastOdometer: number;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  lastServiceAt: Date | null;
};

/** Hasil daftar: satu halaman + jumlah data di kedua tab (untuk label tab). */
export type ListResult<T> = PageResult<T> & { counts: { customers: number; vehicles: number }; isDemo: boolean };

/** Tanggal pengganti untuk "belum pernah servis" supaya ikut terurut paling lama. */
const NEVER = new Date(0);

/** WO yang dihitung sebagai kunjungan servis (WO batal tidak dihitung). */
const LAST_VISIT = {
  where: { workStatus: { not: "DIBATALKAN" as const } },
  orderBy: { createdAt: "desc" as const },
  take: 1,
  select: { createdAt: true },
};

/**
 * Syarat pencarian pelanggan: nama, email, No HP, atau plat mobilnya.
 */
function customerWhere(query: string): Prisma.CustomerWhereInput {
  if (!query) return {};
  const terms = toSearchTerms(query);
  const or: Prisma.CustomerWhereInput[] = [
    { name: { contains: terms.text, mode: "insensitive" } },
    { email: { contains: terms.text, mode: "insensitive" } },
    { vehicles: { some: { plateKey: { contains: terms.plateKey } } } },
  ];
  for (const phone of terms.phones) or.push({ phone: { contains: phone } });
  return { OR: or };
}

/**
 * Syarat pencarian kendaraan: plat, merek/model, VIN, atau nama/No HP pemilik.
 */
function vehicleWhere(query: string): Prisma.VehicleWhereInput {
  if (!query) return {};
  const terms = toSearchTerms(query);
  const or: Prisma.VehicleWhereInput[] = [
    { plateKey: { contains: terms.plateKey } },
    { brand: { contains: terms.text, mode: "insensitive" } },
    { model: { contains: terms.text, mode: "insensitive" } },
    { vin: { contains: terms.plateKey } },
    { customer: { name: { contains: terms.text, mode: "insensitive" } } },
  ];
  for (const phone of terms.phones) or.push({ customer: { phone: { contains: phone } } });
  return { OR: or };
}

/** Nilai pembanding tiap kolom urut di tab Pelanggan. */
const CUSTOMER_SORT_VALUE: Record<CustomerSortKey, (row: CustomerRow) => SortValue> = {
  nama: (row) => row.name,
  mobil: (row) => row.vehicleCount,
  servis: (row) => row.lastServiceAt ?? NEVER,
};

/** Nilai pembanding tiap kolom urut di tab Kendaraan. */
const VEHICLE_SORT_VALUE: Record<VehicleSortKey, (row: VehicleRow) => SortValue> = {
  plat: (row) => row.plateNumber,
  kendaraan: (row) => `${row.brand} ${row.model}`,
  pemilik: (row) => row.ownerName,
  km: (row) => row.lastOdometer,
  servis: (row) => row.lastServiceAt ?? NEVER,
};

/**
 * Jumlah seluruh pelanggan & kendaraan (tanpa filter) untuk label tab,
 * dan penanda apakah data yang tampil adalah data demo.
 */
async function getListMeta(): Promise<{ counts: { customers: number; vehicles: number }; isDemo: boolean }> {
  const [customers, vehicles, setting] = await Promise.all([
    prisma.customer.count(),
    prisma.vehicle.count(),
    prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } }),
  ]);
  return { counts: { customers, vehicles }, isDemo: setting?.demoData ?? false };
}

/**
 * Ambil semua pelanggan yang cocok dengan kata kunci (belum diurutkan).
 */
async function findCustomers(query: string): Promise<CustomerRow[]> {
  const customers = await prisma.customer.findMany({
    where: customerWhere(query),
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      vehicles: { select: { workOrders: LAST_VISIT } },
    },
  });
  return customers.map((customer) => {
    let lastServiceAt: Date | null = null;
    for (const vehicle of customer.vehicles) {
      const visit = vehicle.workOrders[0]?.createdAt;
      if (visit && (!lastServiceAt || visit > lastServiceAt)) lastServiceAt = visit;
    }
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      vehicleCount: customer.vehicles.length,
      lastServiceAt,
    };
  });
}

/**
 * Ambil semua kendaraan yang cocok dengan kata kunci (belum diurutkan).
 */
async function findVehicles(query: string): Promise<VehicleRow[]> {
  const vehicles = await prisma.vehicle.findMany({
    where: vehicleWhere(query),
    select: {
      id: true,
      plateNumber: true,
      brand: true,
      model: true,
      year: true,
      color: true,
      lastOdometer: true,
      customer: { select: { id: true, name: true, phone: true } },
      workOrders: LAST_VISIT,
    },
  });
  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    plateNumber: vehicle.plateNumber,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    color: vehicle.color,
    lastOdometer: vehicle.lastOdometer,
    ownerId: vehicle.customer.id,
    ownerName: vehicle.customer.name,
    ownerPhone: vehicle.customer.phone,
    lastServiceAt: vehicle.workOrders[0]?.createdAt ?? null,
  }));
}

/**
 * Urutkan baris dengan bubble sort (ketentuan tugas), lalu potong satu halaman.
 * Data bengkel kecil (ratusan baris), jadi diurutkan di server aplikasi.
 */
function sortAndPaginate<T>(rows: T[], getValue: (row: T) => SortValue, order: SortOrder, page: number): PageResult<T> {
  return paginate(sortBy(rows, getValue, order), page);
}

/**
 * Daftar pelanggan untuk tab Pelanggan.
 */
export async function getCustomerList(params: ListParams): Promise<ListResult<CustomerRow>> {
  const [rows, meta] = await Promise.all([findCustomers(params.query), getListMeta()]);
  const getValue = CUSTOMER_SORT_VALUE[params.sort as CustomerSortKey];
  return { ...sortAndPaginate(rows, getValue, params.order, params.page), ...meta };
}

/**
 * Daftar kendaraan untuk tab Kendaraan.
 */
export async function getVehicleList(params: ListParams): Promise<ListResult<VehicleRow>> {
  const [rows, meta] = await Promise.all([findVehicles(params.query), getListMeta()]);
  const getValue = VEHICLE_SORT_VALUE[params.sort as VehicleSortKey];
  return { ...sortAndPaginate(rows, getValue, params.order, params.page), ...meta };
}

/**
 * Daftar ringkas seluruh pelanggan (diurutkan dengan bubble sort) untuk dropdown form Mobil Masuk.
 */
export async function getCustomerOptions(): Promise<CustomerOption[]> {
  const rows = await prisma.customer.findMany({
    select: { id: true, name: true, phone: true },
  });
  return sortBy(rows, (row) => row.name, "asc");
}

/**
 * Ambil detail lengkap satu kendaraan beserta riwayat servis dan informasi pemiliknya.
 * Mengembalikan null bila ID kendaraan tidak ditemukan.
 */
export async function getVehicleDetail(vehicleId: string): Promise<VehicleDetail | null> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: {
      id: true,
      plateNumber: true,
      brand: true,
      model: true,
      year: true,
      color: true,
      vin: true,
      lastOdometer: true,
      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          address: true,
          vehicles: {
            where: { id: { not: vehicleId } },
            select: { id: true, plateNumber: true, brand: true, model: true, year: true },
          },
        },
      },
      workOrders: {
        select: {
          id: true,
          code: true,
          createdAt: true,
          odometer: true,
          complaint: true,
          workStatus: true,
          paymentStatus: true,
          estimatedTotal: true,
          items: { select: { type: true, name: true, subtotal: true } },
          transaction: { select: { total: true } },
        },
      },
      reminders: {
        where: { status: "AKTIF" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { nextOdometer: true, nextDate: true },
      },
    },
  });

  if (!vehicle) return null;

  const sortedOrders = sortBy(vehicle.workOrders, (wo) => wo.createdAt, "desc");
  const history: VehicleServiceHistoryRow[] = sortedOrders.map((wo) => {
    const services = wo.items.filter((item) => item.type === "JASA").map((item) => item.name);
    const parts = wo.items.filter((item) => item.type === "SPAREPART").map((item) => item.name);
    const title = services[0] ?? wo.complaint;
    const detailItems = [...services.slice(1), ...parts];
    const summary = detailItems.length > 0 ? detailItems.join(", ") : wo.complaint;
    const itemsTotal = wo.items.reduce((acc, item) => acc + item.subtotal, 0);
    const totalAmount = wo.transaction?.total ?? (itemsTotal > 0 ? itemsTotal : wo.estimatedTotal);
    const column = wo.workStatus === "DIBATALKAN" ? "DIBATALKAN" : (toKanbanColumn(wo.workStatus, wo.paymentStatus) ?? "ANTRE");

    return {
      id: wo.id,
      code: wo.code,
      createdAt: wo.createdAt,
      odometer: wo.odometer,
      title,
      summary,
      totalAmount,
      column,
    };
  });

  return {
    id: vehicle.id,
    plateNumber: vehicle.plateNumber,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    color: vehicle.color,
    vin: vehicle.vin,
    lastOdometer: vehicle.lastOdometer,
    owner: {
      id: vehicle.customer.id,
      name: vehicle.customer.name,
      phone: vehicle.customer.phone,
      email: vehicle.customer.email,
      address: vehicle.customer.address,
      otherVehicles: vehicle.customer.vehicles,
    },
    history,
    activeReminder: vehicle.reminders[0] ?? null,
  };
}
