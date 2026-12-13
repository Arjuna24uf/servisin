import { ShieldX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROLE_LABEL } from "@/server/auth/roles";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Akses ditolak — SERVISIN" };

/**
 * Halaman tujuan saat role pengguna tidak boleh membuka sebuah halaman.
 */
export default async function AccessDeniedPage() {
  const user = await requireUser();
  return (
    <Card className="mx-auto mt-6 flex max-w-lg flex-col items-center gap-3 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-danger-soft text-danger-strong">
        <ShieldX className="size-7" aria-hidden />
      </span>
      <h1 className="font-heading text-xl font-bold text-ink">Akses ditolak</h1>
      <p className="max-w-sm text-sm text-muted">
        Halaman ini khusus Admin. Kamu masuk sebagai <strong className="text-ink">{ROLE_LABEL[user.role]}</strong>. Hubungi pemilik bengkel bila butuh akses.
      </p>
      <Link href="/beranda" className={buttonClasses("secondary", "md", "mt-2")}>
        Kembali ke Beranda
      </Link>
    </Card>
  );
}
