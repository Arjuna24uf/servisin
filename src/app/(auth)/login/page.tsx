import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AssetImage } from "@/components/AssetImage";
import { LoginForm } from "@/features/auth/LoginForm";
import { safeRedirectPath } from "@/features/auth/safeRedirect";
import { getCurrentUser } from "@/server/auth/dal";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Masuk — SERVISIN" };

const HIGHLIGHTS = ["Work order & ACC pelanggan tercatat rapi", "Kasir cepat: tunai, transfer, QRIS", "Stok sparepart tidak pernah minus"];

/** Akun demo hanya ditampilkan saat development dengan data demo. */
const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@servisin.test", password: "Servisin123" },
  { role: "Kasir", email: "kasir@servisin.test", password: "Kasir12345" },
];

/**
 * Apakah kotak akun demo boleh ditampilkan (development + database demo).
 */
async function shouldShowDemoAccounts(): Promise<boolean> {
  if (process.env.NODE_ENV === "production") return false;
  try {
    const setting = await prisma.workshopSetting.findUnique({ where: { id: 1 }, select: { demoData: true } });
    return setting?.demoData === true;
  } catch {
    return false;
  }
}

/**
 * Halaman login. Pengguna yang sudah login langsung diarahkan ke Beranda.
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  if (await getCurrentUser()) redirect(safeRedirectPath(nextPath));
  const showDemo = await shouldShowDemoAccounts();

  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-white lg:flex xl:p-14">
        <AssetImage id="servisin-logo-light" alt="SERVISIN" displayWidth={150} priority />
        <div className="flex flex-col gap-6">
          <h2 className="max-w-md font-heading text-[34px] leading-tight font-extrabold tracking-tight">Bengkel lebih tertib, kasir lebih cepat.</h2>
          <ul className="flex flex-col gap-3 text-white/90">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-center gap-2.5">
                <CircleCheck className="size-5 text-orange" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center rounded-card bg-white/95 p-6">
          <AssetImage id="garage-hero" alt="Ilustrasi gedung bengkel SERVISIN" displayWidth={335} priority />
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <AssetImage id="servisin-logo" alt="SERVISIN" displayWidth={120} priority />
          </div>
          <h1 className="font-heading text-[28px] font-extrabold tracking-tight text-ink">Masuk ke SERVISIN</h1>
          <p className="mt-2 mb-7 text-sm text-muted">Kelola operasional bengkel dengan lebih mudah, cepat, dan terstruktur.</p>
          <LoginForm next={nextPath} />

          {showDemo && (
            <div className="mt-8 rounded-control border border-dashed border-teal/50 bg-teal-soft/60 p-4 text-sm">
              <p className="mb-2 font-semibold text-teal-strong">Akun demo (hanya tampil saat development)</p>
              <ul className="flex flex-col gap-1 text-ink">
                {DEMO_ACCOUNTS.map((account) => (
                  <li key={account.email} className="flex flex-wrap gap-x-2">
                    <span className="w-12 font-medium">{account.role}</span>
                    <span className="font-mono text-[13px]">{account.email}</span>
                    <span className="font-mono text-[13px] text-muted">/ {account.password}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
