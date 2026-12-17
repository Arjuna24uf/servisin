import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Buat satu PrismaClient yang terhubung ke PostgreSQL lewat adapter `pg`.
 *
 * @throws Error bila DATABASE_URL belum diisi di environment.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diatur. Salin .env.example menjadi .env.");
  }
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: 6,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    }),
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Klien database bersama. Saat development, hot reload Next.js memuat ulang
 * modul berkali-kali; klien disimpan di `globalThis` supaya koneksi tidak
 * terus bertambah.
 */
export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
