import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { AksesDitolakError } from "@/domain/errors";
import { prisma } from "@/server/db";
import type { Role } from "./roles";
import { SESSION_COOKIE, verifySessionToken } from "./token";

export type { Role } from "./roles";

/**
 * Data Access Layer (DAL) autentikasi: satu-satunya tempat yang memutuskan
 * "siapa yang sedang login" dan "boleh atau tidak". Semua halaman & server
 * action yang dilindungi wajib lewat sini.
 */

/** Data pengguna yang aman dikirim ke UI (tanpa hash password). */
export type CurrentUser = { id: string; name: string; email: string; role: Role };

/**
 * Pengguna yang sedang login, atau null. Role & status aktif selalu dibaca
 * dari database, bukan dari token, sehingga akun yang dinonaktifkan atau
 * diganti role-nya langsung berlaku.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/**
 * Wajib login. Bila belum, arahkan ke halaman login.
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Wajib login DAN punya salah satu role. Dipakai di halaman (server component):
 * role yang tidak sesuai diarahkan ke halaman "Akses ditolak".
 */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/akses-ditolak");
  return user;
}

/**
 * Versi untuk server action: bukan redirect, tapi melempar AksesDitolakError
 * supaya action bisa menangkapnya (try/catch) dan menampilkan pesan.
 *
 * @throws AksesDitolakError bila belum login atau role tidak sesuai.
 */
export async function authorizeAction(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role)) throw new AksesDitolakError();
  return user;
}
