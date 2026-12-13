import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/server/auth/token";

/**
 * Proxy (dulu "middleware") berjalan sebelum setiap halaman.
 *
 * Ini hanya pemeriksaan cepat ("optimistic check"): cukup cek tanda tangan
 * cookie, tanpa database. Keputusan akhir (akun aktif? role cocok?) tetap di
 * server lewat requireUser/requireRole/authorizeAction di src/server/auth/dal.ts.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) return NextResponse.next();

  const loginUrl = new URL("/login", request.nextUrl);
  if (pathname !== "/") loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Lewati file statis Next, aset gambar, dan ikon.
  matcher: ["/((?!_next/static|_next/image|assets/|favicon.ico|icon.png|apple-icon.png).*)"],
};
