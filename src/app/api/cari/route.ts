import { NextResponse } from "next/server";
import { toPlateKey } from "@/domain/validation";
import { getCurrentUser } from "@/server/auth/dal";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export type GlobalSearchItem = {
  id: string;
  group: "Work Order" | "Kendaraan" | "Pelanggan" | "Sparepart";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
};

/**
 * Endpoint pencarian cepat Command Palette (Ctrl + K).
 * Mencari Work Order, Kendaraan (plat), Pelanggan, dan Sparepart sekaligus.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ items: [] }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const raw = (searchParams.get("q") ?? "").trim();
  if (raw.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const plateKeyQuery = toPlateKey(raw);

  const [workOrders, vehicles, customers, spareparts] = await Promise.all([
    prisma.workOrder.findMany({
      where: {
        OR: [
          { code: { contains: raw, mode: "insensitive" } },
          { complaint: { contains: raw, mode: "insensitive" } },
          { vehicle: { plateKey: { contains: plateKeyQuery } } },
          { vehicle: { customer: { name: { contains: raw, mode: "insensitive" } } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        code: true,
        workStatus: true,
        paymentStatus: true,
        complaint: true,
        vehicle: { select: { plateNumber: true, brand: true, model: true } },
      },
    }),
    prisma.vehicle.findMany({
      where: {
        OR: [
          { plateKey: { contains: plateKeyQuery } },
          { brand: { contains: raw, mode: "insensitive" } },
          { model: { contains: raw, mode: "insensitive" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 4,
      select: {
        id: true,
        plateNumber: true,
        brand: true,
        model: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: raw, mode: "insensitive" } },
          { phone: { contains: raw.replace(/[\s-]/g, "") } },
        ],
      },
      take: 4,
      select: { id: true, name: true, phone: true },
    }),
    prisma.sparepart.findMany({
      where: {
        isActive: true,
        OR: [
          { code: { contains: raw, mode: "insensitive" } },
          { name: { contains: raw, mode: "insensitive" } },
        ],
      },
      take: 4,
      select: { id: true, code: true, name: true, stock: true, unit: true },
    }),
  ]);

  const items: GlobalSearchItem[] = [
    ...workOrders.map((wo) => ({
      id: `wo-${wo.id}`,
      group: "Work Order" as const,
      title: `${wo.code} — ${wo.vehicle.plateNumber}`,
      subtitle: `${wo.vehicle.brand} ${wo.vehicle.model} · ${wo.complaint}`,
      href: `/work-order/${wo.id}`,
      badge: wo.paymentStatus === "LUNAS" ? "LUNAS" : wo.workStatus,
    })),
    ...vehicles.map((v) => ({
      id: `veh-${v.id}`,
      group: "Kendaraan" as const,
      title: `${v.plateNumber} — ${v.brand} ${v.model}`,
      subtitle: `Pemilik: ${v.customer.name}`,
      href: `/pelanggan/kendaraan/${v.id}`,
    })),
    ...customers.map((c) => ({
      id: `cust-${c.id}`,
      group: "Pelanggan" as const,
      title: c.name,
      subtitle: `HP: ${c.phone}`,
      href: `/pelanggan?q=${encodeURIComponent(c.name)}`,
    })),
    ...spareparts.map((p) => ({
      id: `part-${p.id}`,
      group: "Sparepart" as const,
      title: `${p.code} — ${p.name}`,
      subtitle: `Stok tersedia: ${p.stock} ${p.unit}`,
      href: `/gudang`,
      badge: `Stok ${p.stock}`,
    })),
  ];

  return NextResponse.json({ items });
}
