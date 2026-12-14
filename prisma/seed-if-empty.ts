/**
 * Seed otomatis yang aman untuk deploy cloud (Vercel + Neon):
 * Hanya menjalankan `prisma/seed.ts` bila tabel User masih kosong (deploy perdana)
 * dan password seed sudah diatur. Deploy berikutnya tidak pernah menghapus data.
 */

import "dotenv/config";

import { spawnSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.log("[seed-if-empty] DATABASE_URL tidak ditemukan, lewati seed.");
    return;
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  let userCount = 0;
  try {
    userCount = await prisma.user.count();
  } finally {
    await prisma.$disconnect();
  }

  if (userCount > 0) {
    console.log(`[seed-if-empty] Database sudah memiliki ${userCount} akun, lewati seed.`);
    return;
  }

  if (!process.env.SEED_ADMIN_PASSWORD || !process.env.SEED_KASIR_PASSWORD) {
    console.log("[seed-if-empty] SEED_ADMIN_PASSWORD / SEED_KASIR_PASSWORD belum diatur, lewati seed.");
    return;
  }

  console.log("[seed-if-empty] Database kosong — mengisi data demo perdana...");
  const result = spawnSync("pnpm", ["db:seed"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main().catch((error: unknown) => {
  console.error("[seed-if-empty] Gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
