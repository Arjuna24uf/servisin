"use server";

import { redirect } from "next/navigation";
import { AppError, PESAN_ERROR_UMUM } from "@/domain/errors";
import { validateField } from "@/domain/validation";
import { authenticate } from "@/server/auth/authenticate";
import { createSession, deleteSession } from "@/server/auth/session";
import { safeRedirectPath } from "./safeRedirect";

/** Hasil action login yang ditampilkan form. `undefined` = belum pernah submit. */
export type LoginState =
  | {
      message?: string;
      fieldErrors?: { email?: string; password?: string };
      email: string;
    }
  | undefined;

/**
 * Server action login: validasi regex di server, cek akun, buat sesi, lalu
 * arahkan ke halaman tujuan.
 */
export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";

  // Validasi ulang di server: form di browser bisa saja dilewati.
  const emailCheck = validateField("email", rawEmail);
  const passwordCheck = validateField("password", password);
  if (!emailCheck.valid || !passwordCheck.valid) {
    return {
      email: rawEmail,
      fieldErrors: {
        email: emailCheck.valid ? undefined : emailCheck.message,
        password: passwordCheck.valid ? undefined : passwordCheck.message,
      },
    };
  }

  try {
    const user = await authenticate(emailCheck.value, password);
    await createSession({ userId: user.id, role: user.role }, remember);
  } catch (error) {
    if (error instanceof AppError) return { email: rawEmail, message: error.message };
    // Error tak terduga (mis. database mati): catat namanya saja, tanpa data login.
    console.error("[login] gagal:", error instanceof Error ? error.name : "unknown");
    return { email: rawEmail, message: PESAN_ERROR_UMUM };
  }

  // redirect() bekerja dengan melempar sinyal khusus, jadi harus di luar try/catch.
  redirect(safeRedirectPath(formData.get("next")));
}

/**
 * Server action logout: hapus cookie sesi lalu kembali ke halaman login.
 */
export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
