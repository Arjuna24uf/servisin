import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionExpiry, signSessionToken, type SessionPayload } from "./token";

/**
 * Simpan sesi baru di cookie httpOnly (tidak bisa dibaca JavaScript di browser).
 */
export async function createSession(payload: SessionPayload, remember: boolean): Promise<void> {
  const expiresAt = sessionExpiry(remember);
  const token = await signSessionToken(payload, expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Tanpa "Ingat saya": cookie hilang saat browser ditutup.
    ...(remember ? { expires: expiresAt } : {}),
  });
}

/**
 * Hapus cookie sesi (logout).
 */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
