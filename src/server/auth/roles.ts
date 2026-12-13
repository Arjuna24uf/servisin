/**
 * Role pengguna (sama dengan enum Role di database). Dipisah dari dal.ts
 * supaya bisa diimpor komponen client tanpa ikut membawa kode server.
 */
export type Role = "ADMIN" | "KASIR";

/** Label role untuk tampilan. */
export const ROLE_LABEL: Record<Role, string> = { ADMIN: "Admin", KASIR: "Kasir" };
