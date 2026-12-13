/**
 * Hash & cek password dengan bcrypt.
 *
 * Sengaja tanpa `server-only` supaya bisa dipakai juga oleh script seed.
 * Modul ini tidak memuat rahasia; yang rahasia hanya hasil hash di database.
 */

import bcrypt from "bcryptjs";

/** Tingkat kerja bcrypt. Makin besar makin lambat ditebak (dan makin lambat login). */
const BCRYPT_COST = 12;

/**
 * Ubah password menjadi hash bcrypt (password asli tidak pernah disimpan).
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

/**
 * Cocokkan password yang diketik dengan hash di database.
 */
export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

/**
 * Hash palsu untuk dibandingkan saat email tidak ditemukan, supaya lama proses
 * login sama dan penyerang tidak bisa menebak email mana yang terdaftar.
 */
export const DUMMY_PASSWORD_HASH = "$2b$12$JDSqqIYsMneji0L.YeHTYuXQWDT4Rt/IMKIcIxGVttxi0KnGR/pla";
