import { redirect } from "next/navigation";

/**
 * Halaman akar "/" langsung diarahkan ke Beranda (proxy sudah memastikan
 * pengguna yang belum login dikirim ke /login).
 */
export default function RootPage() {
  redirect("/beranda");
}
