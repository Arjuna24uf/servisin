/**
 * Token sesi (JWT bertanda tangan HS256) memakai `jose`.
 *
 * Token hanya berisi id & role pengguna, tidak ada data sensitif. Tanda tangan
 * membuat token tidak bisa dipalsukan tanpa SESSION_SECRET.
 * Modul ini tidak menyentuh cookie, jadi bisa dipakai di proxy dan unit test.
 */

import { SignJWT, jwtVerify } from "jose";

/** Nama cookie sesi. */
export const SESSION_COOKIE = "servisin_session";

/** Lama sesi biasa: satu shift kerja. */
export const SESSION_HOURS = 12;

/** Lama sesi bila "Ingat saya" dicentang. */
export const REMEMBER_DAYS = 30;

/** Isi token sesi. */
export type SessionPayload = { userId: string; role: "ADMIN" | "KASIR" };

/**
 * Ambil kunci rahasia dari environment.
 *
 * @throws Error bila SESSION_SECRET kosong atau kurang dari 32 karakter.
 */
function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET belum diatur atau kurang dari 32 karakter. Lihat .env.example.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Buat token sesi yang kedaluwarsa pada `expiresAt`.
 */
export async function signSessionToken(payload: SessionPayload, expiresAt: Date): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getSecretKey());
}

/**
 * Baca & periksa token sesi. Mengembalikan null bila token kosong, palsu,
 * atau sudah kedaluwarsa (bukan melempar error).
 */
export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    const role = payload.role;
    if (typeof payload.sub !== "string" || (role !== "ADMIN" && role !== "KASIR")) return null;
    return { userId: payload.sub, role };
  } catch {
    // Token rusak/kedaluwarsa = dianggap belum login. Bukan kesalahan sistem.
    return null;
  }
}

/**
 * Hitung waktu kedaluwarsa sesi.
 */
export function sessionExpiry(remember: boolean, now: Date = new Date()): Date {
  const ms = remember ? REMEMBER_DAYS * 24 * 60 * 60 * 1000 : SESSION_HOURS * 60 * 60 * 1000;
  return new Date(now.getTime() + ms);
}
