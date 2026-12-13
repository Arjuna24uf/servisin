import "server-only";

import { AkunNonaktifError, LoginGagalError } from "@/domain/errors";
import { prisma } from "@/server/db";
import type { CurrentUser } from "./dal";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "./password";

/**
 * Cocokkan email & password dengan database.
 *
 * Pesan gagal sengaja sama ("Email atau password salah") baik email tidak
 * terdaftar maupun password salah, supaya orang lain tidak bisa mengecek
 * email mana yang punya akun (PRD 4.1).
 *
 * @throws LoginGagalError bila email/password tidak cocok.
 * @throws AkunNonaktifError bila password benar tapi akun dinonaktifkan.
 */
export async function authenticate(email: string, password: string): Promise<CurrentUser> {
  const user = await prisma.user.findUnique({ where: { email } });
  // Tetap jalankan bcrypt walau email tidak ada, supaya waktu respons sama.
  const passwordMatches = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) throw new LoginGagalError();
  if (!user.isActive) throw new AkunNonaktifError();

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
