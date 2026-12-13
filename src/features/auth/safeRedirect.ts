/**
 * Pastikan tujuan redirect setelah login adalah halaman di aplikasi ini
 * (diawali "/" tapi bukan "//" atau "/\"), supaya tautan login tidak bisa
 * dipakai untuk melempar pengguna ke situs lain (open redirect).
 */
export function safeRedirectPath(next: unknown, fallback = "/beranda"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  if (next === "/login" || next.startsWith("/login?")) return fallback;
  return next;
}
