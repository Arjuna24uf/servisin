/**
 * Seed DATA DEMO SERVISIN (PRD Part 11).
 *
 * Semua isi di sini fiktif dan ditandai `WorkshopSetting.demoData = true`
 * supaya UI menampilkan label "Data demo". Jalankan: `pnpm db:seed`.
 *
 * Pengaman:
 * - Seed MENGHAPUS isi tabel lalu mengisi ulang. Karena itu seed menolak jalan
 *   bila database sudah berisi data asli (bukan hasil seed demo).
 * - Di database selain localhost, password akun demo WAJIB diisi lewat
 *   SEED_ADMIN_PASSWORD dan SEED_KASIR_PASSWORD (tidak memakai default).
 */

import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { formatDocumentCode } from "../src/domain/codes";
import { addDays, startOfWibDay } from "../src/domain/dates";
import { sortBy } from "../src/domain/sorting/bubbleSort";
import { calculateChange, calculateDiscount, calculateSubtotal, calculateTotal } from "../src/domain/money";
import { PATTERNS, toPlateKey } from "../src/domain/validation";
import { PrismaClient } from "../src/generated/prisma/client";
import type { PaymentMethod, WorkStatus } from "../src/generated/prisma/enums";
import { hashPassword } from "../src/server/auth/password";

// ───────────────────────────── Data master ─────────────────────────────

const WORKSHOP = {
  name: "Bengkel Servisin",
  address: "Jl. Raya Contoh No. 21, Jakarta Timur",
  phone: "081200001234",
  dailyRevenueTarget: 5_000_000,
};

const MECHANICS = ["Joko Susilo", "Agus Wibowo", "Dimas Saputra"];

const CUSTOMERS = [
  { name: "Budi Santoso", phone: "081234567801", vehicle: { plate: "B 1234 KJT", brand: "Toyota", model: "Avanza", year: 2019, color: "Silver", odometer: 68_000 } },
  { name: "Rizki Pratama", phone: "081234567802", vehicle: { plate: "B 2456 RZK", brand: "Honda", model: "HR-V", year: 2021, color: "Putih", odometer: 32_000 } },
  { name: "Andi Setiawan", phone: "081234567803", vehicle: { plate: "D 1789 AST", brand: "Mitsubishi", model: "Xpander", year: 2020, color: "Hitam", odometer: 51_000 } },
  { name: "Dewi Lestari", phone: "081234567804", vehicle: { plate: "B 3321 DWL", brand: "Toyota", model: "Rush", year: 2018, color: "Merah", odometer: 87_000 } },
  { name: "Siti Rahmawati", phone: "081234567805", vehicle: { plate: "B 5567 SRH", brand: "Suzuki", model: "Ertiga", year: 2022, color: "Abu-abu", odometer: 21_000 } },
  { name: "Hendra Wijaya", phone: "081234567806", vehicle: { plate: "F 1122 HWJ", brand: "Daihatsu", model: "Terios", year: 2017, color: "Putih", odometer: 112_000 } },
];

/** `finalStock` = stok akhir setelah semua transaksi demo (beberapa sengaja menipis). */
const SPAREPARTS = [
  { code: "SPR-001", name: "Oli Mesin 10W-40 (1 L)", category: "Oli", unit: "liter", purchasePrice: 95_000, sellingPrice: 125_000, minStock: 12, finalStock: 34 },
  { code: "SPR-002", name: "Filter Oli", category: "Filter", unit: "pcs", purchasePrice: 55_000, sellingPrice: 85_000, minStock: 6, finalStock: 4 },
  { code: "SPR-003", name: "Kampas Rem Depan (set)", category: "Rem", unit: "set", purchasePrice: 240_000, sellingPrice: 320_000, minStock: 4, finalStock: 9 },
  { code: "SPR-004", name: "Aki Kering 45Ah", category: "Kelistrikan", unit: "pcs", purchasePrice: 780_000, sellingPrice: 950_000, minStock: 2, finalStock: 1 },
  { code: "SPR-005", name: "Busi Iridium", category: "Pengapian", unit: "pcs", purchasePrice: 85_000, sellingPrice: 120_000, minStock: 8, finalStock: 22 },
  { code: "SPR-006", name: "Filter Udara", category: "Filter", unit: "pcs", purchasePrice: 90_000, sellingPrice: 135_000, minStock: 4, finalStock: 11 },
  { code: "SPR-007", name: "Ban 185/65 R15", category: "Ban", unit: "pcs", purchasePrice: 690_000, sellingPrice: 850_000, minStock: 4, finalStock: 3 },
  { code: "SPR-008", name: "Shock Absorber Depan", category: "Kaki-kaki", unit: "pcs", purchasePrice: 520_000, sellingPrice: 680_000, minStock: 2, finalStock: 6 },
  { code: "SPR-009", name: "Bohlam Lampu Depan H4", category: "Kelistrikan", unit: "pcs", purchasePrice: 45_000, sellingPrice: 70_000, minStock: 6, finalStock: 15 },
  { code: "SPR-010", name: "Cakram Rem Depan", category: "Rem", unit: "pcs", purchasePrice: 410_000, sellingPrice: 540_000, minStock: 2, finalStock: 5 },
] as const;

const SERVICES = [
  { code: "JSA-001", name: "Ganti Oli", price: 50_000, estimatedMinutes: 30 },
  { code: "JSA-002", name: "Tune Up", price: 350_000, estimatedMinutes: 120 },
  { code: "JSA-003", name: "Ganti Kampas Rem", price: 150_000, estimatedMinutes: 90 },
  { code: "JSA-004", name: "Spooring & Balancing", price: 250_000, estimatedMinutes: 60 },
  { code: "JSA-005", name: "Servis AC", price: 300_000, estimatedMinutes: 120 },
  { code: "JSA-006", name: "Turun Mesin", price: 1_500_000, estimatedMinutes: 960 },
  { code: "JSA-007", name: "Cek Kelistrikan", price: 100_000, estimatedMinutes: 45 },
  { code: "JSA-008", name: "Servis Berkala", price: 250_000, estimatedMinutes: 120 },
] as const;

type SparepartCode = (typeof SPAREPARTS)[number]["code"];
type ServiceCode = (typeof SERVICES)[number]["code"];

/** Paket pekerjaan yang dipakai untuk membuat riwayat transaksi. */
const JOB_PACKAGES: { complaint: string; services: ServiceCode[]; parts: [SparepartCode, number][] }[] = [
  { complaint: "Servis berkala, ganti oli", services: ["JSA-001"], parts: [["SPR-001", 4], ["SPR-002", 1]] },
  { complaint: "Mesin brebet saat pagi", services: ["JSA-002"], parts: [["SPR-005", 4], ["SPR-006", 1]] },
  { complaint: "Rem bunyi dan kurang pakem", services: ["JSA-003"], parts: [["SPR-003", 1]] },
  { complaint: "Setir menarik ke kiri", services: ["JSA-004"], parts: [] },
  { complaint: "AC kurang dingin", services: ["JSA-005"], parts: [] },
  { complaint: "Mobil susah distarter", services: ["JSA-007"], parts: [["SPR-004", 1]] },
  { complaint: "Lampu depan redup", services: ["JSA-007"], parts: [["SPR-009", 2]] },
  { complaint: "Ganti ban depan", services: ["JSA-004"], parts: [["SPR-007", 2]] },
  { complaint: "Servis berkala 40.000 km", services: ["JSA-008"], parts: [["SPR-001", 4], ["SPR-002", 1], ["SPR-006", 1]] },
];

// ───────────────────────────── Tipe bantu ─────────────────────────────

type DraftItem = { type: "JASA" | "SPAREPART"; code: string; name: string; quantity: number; unitPrice: number };

type DraftWorkOrder = {
  createdAt: Date;
  customerIndex: number;
  mechanicIndex: number | null;
  complaint: string;
  status: WorkStatus;
  paid: boolean;
  method: PaymentMethod;
  useVoucher: boolean;
  items: DraftItem[];
};

type DraftDirectSale = { createdAt: Date; method: PaymentMethod; items: DraftItem[] };

// ───────────────────────────── Fungsi bantu ─────────────────────────────

/**
 * Pembuat angka acak yang hasilnya selalu sama untuk seed yang sama
 * (mulberry32), supaya data demo tidak berubah tiap kali seed dijalankan.
 */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Ambil satu elemen acak dari daftar.
 */
function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/**
 * Waktu `hour:minute` WIB pada hari `dayOffset` (0 = hari ini, -1 = kemarin).
 */
function wibTime(dayOffset: number, hour: number, minute = 0): Date {
  const dayStart = addDays(startOfWibDay(new Date()), dayOffset);
  return new Date(dayStart.getTime() + (hour * 60 + minute) * 60_000);
}

/**
 * Ubah paket pekerjaan menjadi daftar item dengan snapshot harga master.
 */
function packageToItems(pkg: (typeof JOB_PACKAGES)[number]): DraftItem[] {
  const serviceItems: DraftItem[] = pkg.services.map((code) => {
    const service = SERVICES.find((s) => s.code === code)!;
    return { type: "JASA", code, name: service.name, quantity: 1, unitPrice: service.price };
  });
  const partItems: DraftItem[] = pkg.parts.map(([code, quantity]) => {
    const part = SPAREPARTS.find((p) => p.code === code)!;
    return { type: "SPAREPART", code, name: part.name, quantity, unitPrice: part.sellingPrice };
  });
  return [...serviceItems, ...partItems];
}

/**
 * Susun rencana work order: riwayat 13 hari ke belakang (semua lunas)
 * ditambah WO hari ini di setiap status kanban.
 */
function planWorkOrders(): DraftWorkOrder[] {
  const random = createRandom(20261213);
  const methods: PaymentMethod[] = ["TUNAI", "TUNAI", "TRANSFER", "QRIS"];
  const plans: DraftWorkOrder[] = [];

  for (let dayOffset = -13; dayOffset <= -1; dayOffset++) {
    const count = 2 + Math.floor(random() * 3);
    for (let i = 0; i < count; i++) {
      plans.push({
        createdAt: wibTime(dayOffset, 8 + i * 2, Math.floor(random() * 50)),
        customerIndex: Math.floor(random() * CUSTOMERS.length),
        mechanicIndex: Math.floor(random() * MECHANICS.length),
        ...(() => {
          const pkg = pick(JOB_PACKAGES, random);
          return { complaint: pkg.complaint, items: packageToItems(pkg) };
        })(),
        status: "SELESAI",
        paid: true,
        method: pick(methods, random),
        useVoucher: dayOffset === -1 && i === 0,
      });
    }
  }

  const today = (hour: number, minute: number) => wibTime(0, hour, minute);
  plans.push(
    { createdAt: today(7, 45), customerIndex: 1, mechanicIndex: 1, complaint: "Servis berkala, ganti oli", items: packageToItems(JOB_PACKAGES[0]), status: "SELESAI", paid: true, method: "TUNAI", useVoucher: false },
    { createdAt: today(8, 10), customerIndex: 2, mechanicIndex: 2, complaint: "Mesin brebet saat pagi", items: packageToItems(JOB_PACKAGES[1]), status: "SELESAI", paid: false, method: "TUNAI", useVoucher: false },
    {
      createdAt: today(8, 30),
      customerIndex: 0,
      mechanicIndex: 0,
      complaint: "Oli rembes dan tenaga mesin turun",
      items: [
        { type: "JASA", code: "JSA-006", name: "Turun Mesin", quantity: 1, unitPrice: 1_500_000 },
        { type: "SPAREPART", code: "SPR-001", name: "Oli Mesin 10W-40 (1 L)", quantity: 4, unitPrice: 125_000 },
        { type: "SPAREPART", code: "SPR-002", name: "Filter Oli", quantity: 1, unitPrice: 85_000 },
      ],
      status: "DIKERJAKAN",
      paid: false,
      method: "TUNAI",
      useVoucher: false,
    },
    { createdAt: today(9, 15), customerIndex: 3, mechanicIndex: 1, complaint: "AC kurang dingin", items: packageToItems(JOB_PACKAGES[4]), status: "DIKERJAKAN", paid: false, method: "TUNAI", useVoucher: false },
    { createdAt: today(9, 40), customerIndex: 4, mechanicIndex: null, complaint: "Rem bunyi dan kurang pakem", items: packageToItems(JOB_PACKAGES[2]), status: "TUNGGU_ACC", paid: false, method: "TUNAI", useVoucher: false },
    { createdAt: today(10, 5), customerIndex: 5, mechanicIndex: null, complaint: "Bunyi kasar dari kaki-kaki saat belok", items: [], status: "ANTRE", paid: false, method: "TUNAI", useVoucher: false },
  );
  return plans;
}

/**
 * Transaksi langsung (beli sparepart tanpa servis), hari ini dan kemarin.
 */
function planDirectSales(): DraftDirectSale[] {
  const oil = SPAREPARTS[0];
  const bulb = SPAREPARTS[8];
  return [
    { createdAt: wibTime(-1, 15, 20), method: "QRIS", items: [{ type: "SPAREPART", code: bulb.code, name: bulb.name, quantity: 2, unitPrice: bulb.sellingPrice }] },
    { createdAt: wibTime(0, 9, 55), method: "QRIS", items: [{ type: "SPAREPART", code: oil.code, name: oil.name, quantity: 2, unitPrice: oil.sellingPrice }] },
  ];
}

/**
 * Hitung pemakaian sparepart dari transaksi yang sudah lunas
 * (stok dipotong saat pembayaran, lihat docs/DATABASE.md).
 */
function sumPartUsage(workOrders: DraftWorkOrder[], directSales: DraftDirectSale[]): Map<string, number> {
  const usage = new Map<string, number>();
  const paidItems = [...workOrders.filter((wo) => wo.paid).flatMap((wo) => wo.items), ...directSales.flatMap((s) => s.items)];
  for (const item of paidItems) {
    if (item.type === "SPAREPART") usage.set(item.code, (usage.get(item.code) ?? 0) + item.quantity);
  }
  return usage;
}

/**
 * Status yang dilewati WO dari awal sampai status akhirnya.
 */
function statusPath(status: WorkStatus): WorkStatus[] {
  const flow: WorkStatus[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN", "SELESAI"];
  return flow.slice(0, flow.indexOf(status) + 1);
}

/**
 * Nominal uang tunai yang "diterima": dibulatkan ke atas ke Rp50.000.
 */
function cashReceived(total: number): number {
  return Math.ceil(total / 50_000) * 50_000;
}

/**
 * Ambil password akun demo dari environment. Default hanya boleh dipakai
 * untuk database lokal.
 *
 * @throws Error bila password wajib tapi kosong, atau formatnya lemah.
 */
function resolveSeedPassword(envName: string, localDefault: string, isLocalDatabase: boolean): string {
  const value = process.env[envName];
  if (!value && !isLocalDatabase) {
    throw new Error(`${envName} wajib diisi untuk database selain localhost.`);
  }
  const password = value || localDefault;
  if (!PATTERNS.password.test(password)) {
    throw new Error(`${envName} minimal 8 karakter dan memuat huruf besar, huruf kecil, dan angka.`);
  }
  return password;
}

/**
 * Apakah DATABASE_URL menunjuk ke mesin lokal.
 */
function isLocalDatabaseUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * Tolak seed bila database berisi data asli.
 *
 * @throws Error bila ada data yang bukan hasil seed demo.
 */
async function assertSafeToReset(prisma: PrismaClient): Promise<void> {
  const [setting, userCount] = await Promise.all([prisma.workshopSetting.findUnique({ where: { id: 1 } }), prisma.user.count()]);
  const hasData = setting !== null || userCount > 0;
  if (hasData && setting?.demoData !== true) {
    throw new Error("Database berisi data asli (bukan data demo). Seed dibatalkan supaya data tidak terhapus.");
  }
}

/**
 * Kosongkan semua tabel, urut dari tabel anak ke tabel induk.
 */
async function clearDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.serviceReminder.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.transactionItem.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.voucher.deleteMany(),
    prisma.workOrderStatusHistory.deleteMany(),
    prisma.workOrderItem.deleteMany(),
    prisma.workOrder.deleteMany(),
    prisma.inventoryMovement.deleteMany(),
    prisma.service.deleteMany(),
    prisma.sparepart.deleteMany(),
    prisma.mechanic.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.user.deleteMany(),
    prisma.workshopSetting.deleteMany(),
  ]);
}

// ───────────────────────────── Proses utama ─────────────────────────────

/**
 * Jalankan seluruh proses seed.
 */
async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL belum diatur. Salin .env.example menjadi .env.");
  const isLocal = isLocalDatabaseUrl(databaseUrl);
  const adminPassword = resolveSeedPassword("SEED_ADMIN_PASSWORD", "Servisin123", isLocal);
  const kasirPassword = resolveSeedPassword("SEED_KASIR_PASSWORD", "Kasir12345", isLocal);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    await assertSafeToReset(prisma);
    await clearDatabase(prisma);
    await seedAll(prisma, adminPassword, kasirPassword);
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Isi semua tabel dengan data demo.
 */
async function seedAll(prisma: PrismaClient, adminPassword: string, kasirPassword: string): Promise<void> {
  const seedStart = wibTime(-20, 8);

  await prisma.workshopSetting.create({ data: { id: 1, ...WORKSHOP, demoData: true } });

  const [admin, kasir] = await Promise.all([
    prisma.user.create({ data: { name: "Raka Aditya", email: "admin@servisin.test", role: "ADMIN", passwordHash: await hashPassword(adminPassword) } }),
    prisma.user.create({ data: { name: "Sinta Maharani", email: "kasir@servisin.test", role: "KASIR", passwordHash: await hashPassword(kasirPassword) } }),
  ]);
  await prisma.user.create({
    data: { name: "Kasir Lama", email: "nonaktif@servisin.test", role: "KASIR", isActive: false, passwordHash: await hashPassword(kasirPassword) },
  });

  const mechanics = await Promise.all(MECHANICS.map((name) => prisma.mechanic.create({ data: { name } })));

  const customers = await Promise.all(
    CUSTOMERS.map((c) =>
      prisma.customer.create({
        data: {
          name: c.name,
          phone: c.phone,
          createdAt: seedStart,
          vehicles: {
            create: {
              plateNumber: c.vehicle.plate,
              plateKey: toPlateKey(c.vehicle.plate),
              brand: c.vehicle.brand,
              model: c.vehicle.model,
              year: c.vehicle.year,
              color: c.vehicle.color,
              lastOdometer: c.vehicle.odometer,
              createdAt: seedStart,
            },
          },
        },
        include: { vehicles: true },
      }),
    ),
  );

  const services = new Map<string, string>();
  for (const s of SERVICES) {
    const row = await prisma.service.create({ data: s });
    services.set(s.code, row.id);
  }

  const workOrders = sortBy(planWorkOrders(), (wo) => wo.createdAt, "asc");
  const directSales = planDirectSales();
  const usage = sumPartUsage(workOrders, directSales);

  const parts = new Map<string, { id: string; stock: number }>();
  for (const { finalStock, ...part } of SPAREPARTS) {
    const initialStock = finalStock + (usage.get(part.code) ?? 0);
    const row = await prisma.sparepart.create({ data: { ...part, stock: finalStock, createdAt: seedStart } });
    await prisma.inventoryMovement.create({
      data: { sparepartId: row.id, type: "MASUK", quantity: initialStock, stockAfter: initialStock, reference: "STOK-AWAL", description: "Stok awal (data demo)", userId: admin.id, createdAt: seedStart },
    });
    parts.set(part.code, { id: row.id, stock: initialStock });
  }

  const voucher = await prisma.voucher.create({
    data: { code: "HEMAT10", discountType: "PERSEN", discountValue: 10, maxDiscount: 200_000, minTransaction: 500_000, validFrom: seedStart, validUntil: addDays(seedStart, 60) },
  });

  const woSequence = new Map<string, number>();
  const invSequence = new Map<string, number>();
  /** Nomor urut harian berikutnya untuk sebuah awalan & tanggal. */
  const nextCode = (prefix: "WO" | "INV", date: Date): string => {
    const counter = prefix === "WO" ? woSequence : invSequence;
    const key = startOfWibDay(date).toISOString();
    const next = (counter.get(key) ?? 0) + 1;
    counter.set(key, next);
    return formatDocumentCode(prefix, date, next);
  };

  const sales: { createdAt: Date; reference: string; items: DraftItem[]; type: "PEMAKAIAN_WO" | "PENJUALAN" }[] = [];

  for (const plan of workOrders) {
    const customer = customers[plan.customerIndex];
    const vehicle = customer.vehicles[0];
    const code = nextCode("WO", plan.createdAt);
    const lineItems = plan.items.map((item) => ({ ...item, subtotal: item.quantity * item.unitPrice }));
    const estimatedTotal = calculateSubtotal(lineItems);
    const path = statusPath(plan.status);
    const doneAt = new Date(plan.createdAt.getTime() + 3 * 60 * 60_000);
    const approved = path.includes("DIKERJAKAN");

    const wo = await prisma.workOrder.create({
      data: {
        code,
        vehicleId: vehicle.id,
        mechanicId: plan.mechanicIndex === null ? null : mechanics[plan.mechanicIndex].id,
        createdById: kasir.id,
        odometer: vehicle.lastOdometer,
        complaint: plan.complaint,
        workStatus: plan.status,
        paymentStatus: plan.paid ? "LUNAS" : "BELUM_BAYAR",
        approvalStatus: approved ? "DISETUJUI" : "MENUNGGU",
        approvalAt: approved ? new Date(plan.createdAt.getTime() + 20 * 60_000) : null,
        approvalNote: approved ? "Disetujui pelanggan via telepon" : null,
        estimatedTotal,
        createdAt: plan.createdAt,
        items: {
          create: lineItems.map((item) => ({
            type: item.type,
            serviceId: item.type === "JASA" ? services.get(item.code) : null,
            sparepartId: item.type === "SPAREPART" ? parts.get(item.code)!.id : null,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
          })),
        },
        statusHistory: {
          create: path.map((status, index) => ({
            fromStatus: index === 0 ? null : path[index - 1],
            toStatus: status,
            changedById: kasir.id,
            changedAt: new Date(plan.createdAt.getTime() + index * 30 * 60_000),
          })),
        },
      },
    });

    if (!plan.paid) continue;

    const subtotal = estimatedTotal;
    const discount = plan.useVoucher && subtotal >= voucher.minTransaction ? calculateDiscount(subtotal, { type: "PERSEN", value: 10, maxDiscount: 200_000 }) : 0;
    const total = calculateTotal(subtotal, discount);
    const amountReceived = plan.method === "TUNAI" ? cashReceived(total) : total;
    const invoiceNumber = nextCode("INV", doneAt);

    await prisma.transaction.create({
      data: {
        invoiceNumber,
        workOrderId: wo.id,
        customerId: customer.id,
        cashierId: kasir.id,
        voucherId: discount > 0 ? voucher.id : null,
        subtotal,
        discount,
        total,
        createdAt: doneAt,
        items: {
          create: lineItems.map((item) => ({
            type: item.type,
            serviceId: item.type === "JASA" ? services.get(item.code) : null,
            sparepartId: item.type === "SPAREPART" ? parts.get(item.code)!.id : null,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
          })),
        },
        payment: {
          create: {
            method: plan.method,
            amountReceived,
            change: calculateChange(total, amountReceived),
            reference: plan.method === "TUNAI" ? null : `${plan.method}-${invoiceNumber.slice(-12)}`,
            paidAt: doneAt,
          },
        },
      },
    });
    sales.push({ createdAt: doneAt, reference: invoiceNumber, items: plan.items, type: "PEMAKAIAN_WO" });

    if (plan.items.some((item) => item.code === "JSA-001")) {
      await prisma.serviceReminder.create({
        data: { vehicleId: vehicle.id, sourceWorkOrder: wo.code, nextOdometer: vehicle.lastOdometer + 5_000, nextDate: addDays(doneAt, 90), createdAt: doneAt },
      });
    }
  }

  for (const sale of directSales) {
    const lineItems = sale.items.map((item) => ({ ...item, subtotal: item.quantity * item.unitPrice }));
    const total = calculateSubtotal(lineItems);
    const invoiceNumber = nextCode("INV", sale.createdAt);
    await prisma.transaction.create({
      data: {
        invoiceNumber,
        cashierId: kasir.id,
        subtotal: total,
        total,
        createdAt: sale.createdAt,
        items: {
          create: lineItems.map((item) => ({ type: item.type, sparepartId: parts.get(item.code)!.id, name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, subtotal: item.subtotal })),
        },
        payment: { create: { method: sale.method, amountReceived: total, reference: `QRIS-${invoiceNumber.slice(-12)}`, paidAt: sale.createdAt } },
      },
    });
    sales.push({ createdAt: sale.createdAt, reference: invoiceNumber, items: sale.items, type: "PENJUALAN" });
  }

  // Catatan mutasi stok keluar, urut waktu, dengan stok berjalan.
  for (const sale of sortBy(sales, (s) => s.createdAt, "asc")) {
    for (const item of sale.items) {
      if (item.type !== "SPAREPART") continue;
      const part = parts.get(item.code)!;
      part.stock -= item.quantity;
      await prisma.inventoryMovement.create({
        data: { sparepartId: part.id, type: sale.type, quantity: -item.quantity, stockAfter: part.stock, reference: sale.reference, userId: kasir.id, createdAt: sale.createdAt },
      });
    }
  }

  await prisma.auditLog.create({ data: { userId: admin.id, action: "SEED_DEMO", entity: "Database", detail: { note: "Isi ulang data demo" } } });

  const summary = await Promise.all([prisma.workOrder.count(), prisma.transaction.count(), prisma.inventoryMovement.count()]);
  console.log(`Data demo siap: ${summary[0]} work order, ${summary[1]} transaksi, ${summary[2]} mutasi stok.`);
  console.log("Akun demo: admin@servisin.test (Admin), kasir@servisin.test (Kasir), nonaktif@servisin.test (nonaktif).");
}

main().catch((error: unknown) => {
  console.error("Seed gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
