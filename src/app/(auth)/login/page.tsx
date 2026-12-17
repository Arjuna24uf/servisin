import { ClipboardCheck, PackageCheck, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AssetImage } from "@/components/AssetImage";
import { LoginForm } from "@/features/auth/LoginForm";
import { safeRedirectPath } from "@/features/auth/safeRedirect";
import { getCurrentUser } from "@/server/auth/dal";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Masuk — SERVISIN" };

const FEATURE_PILLS = [
  {
    title: "Kanban WO",
    desc: "Antre hingga Lunas",
    icon: ClipboardCheck,
    tone: "text-[#ffba69] bg-[#ffba69]/15",
  },
  {
    title: "Kasir 80mm",
    desc: "Tunai, QRIS & WA",
    icon: Wallet,
    tone: "text-[#5be2c8] bg-[#5be2c8]/15",
  },
  {
    title: "Stok Aman",
    desc: "Anti minus & mutasi",
    icon: PackageCheck,
    tone: "text-[#7cc8ff] bg-[#7cc8ff]/15",
  },
] as const;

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
 * Halaman login bergaya showroom otomotif modern.
 * Pengguna yang sudah login langsung diarahkan ke Beranda.
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  if (await getCurrentUser()) redirect(safeRedirectPath(nextPath));
  const showDemo = await shouldShowDemoAccounts();

  return (
    <main className="flex min-h-dvh items-center justify-center p-3 sm:p-5 lg:p-6">
      <div className="animate-panel-rise grid w-full max-w-[1220px] overflow-hidden rounded-[24px] border border-border/80 bg-surface shadow-[0_24px_64px_-18px_rgb(7_42_48/0.18)] lg:min-h-[680px] lg:grid-cols-[1.08fr_1fr]">
        {/* Panel Kiri: Dark Petrol-Teal Automotive Showroom Stage (Desktop) */}
        <section className="login-showroom-bg relative hidden flex-col justify-between overflow-hidden p-8 text-white lg:flex xl:p-11">
          {/* Header Brand + Live Status Pill */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AssetImage id="servisin-mark-light" alt="SERVISIN" displayWidth={58} className="shrink-0" priority />
              <div className="leading-none">
                <p className="font-heading text-[23px] font-extrabold tracking-tight text-white">SERVISIN</p>
                <p className="mt-1 text-[11px] font-medium tracking-wide text-white/70">Manajemen Bengkel Mobil</p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
              <span className="size-2 rounded-full bg-[#38e09d] shadow-[0_0_8px_#38e09d]" aria-hidden />
              Sistem Bengkel Aktif
            </span>
          </div>

          {/* Copy Utama + 3 Kartu Fitur Glassmorphism */}
          <div className="relative z-10 my-6 flex flex-col gap-5">
            <div>
              <h2 className="max-w-lg font-heading text-[32px] leading-[1.16] font-extrabold tracking-tight text-white xl:text-[38px]">
                Bengkel lebih tertib,{" "}
                <span className="bg-linear-to-r from-[#ffba69] via-[#f69533] to-[#ffcf8b] bg-clip-text text-transparent">
                  kasir lebih cepat.
                </span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
                Pantau antrean servis, ACC pelanggan, pembayaran nota 80mm, hingga stok sparepart secara real-time dalam satu ruang kerja.
              </p>
            </div>

            <ul className="grid grid-cols-3 gap-2.5">
              {FEATURE_PILLS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.title}
                    className="rounded-[14px] border border-white/12 bg-white/[0.06] p-3 backdrop-blur-md transition-colors hover:bg-white/[0.1]"
                  >
                    <span className={`inline-grid size-8 place-items-center rounded-[10px] ${item.tone}`}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <p className="mt-2 font-heading text-[13px] font-bold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-white/65">{item.desc}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Panggung Showroom Mobil Transparan + Refleksi Lantai (Tanpa Kotak Putih) */}
          <div className="relative z-10 mt-auto pt-4">
            <div className="relative flex min-h-[195px] items-end justify-center">
              {/* Cincin sorot lampu belakang mobil */}
              <span
                className="pointer-events-none absolute bottom-10 left-1/2 h-28 w-[82%] -translate-x-1/2 rounded-full bg-[#1ec8bc]/20 blur-2xl"
                aria-hidden
              />
              {/* Garis tepi panggung showroom */}
              <span
                className="pointer-events-none absolute inset-x-4 bottom-7 h-px bg-linear-to-r from-transparent via-white/30 to-transparent"
                aria-hidden
              />
              {/* Bayangan ban & bodi mobil */}
              <span
                className="pointer-events-none absolute bottom-5 left-1/2 h-5 w-[74%] -translate-x-1/2 rounded-[50%] bg-[#021216]/85 blur-md"
                aria-hidden
              />

              {/* Chip melayang halus di kiri & kanan atas mobil */}
              <div className="pointer-events-none absolute top-0 left-1 flex items-center gap-2 rounded-full border border-white/15 bg-[#062429]/80 px-3 py-1.5 text-[11px] font-semibold text-white/90 shadow-lg backdrop-blur-md">
                <Sparkles className="size-3.5 text-[#ffba69]" aria-hidden />
                Bubble Sort & Validasi Regex
              </div>

              <div className="relative z-10 pb-2">
                <AssetImage
                  id="vehicle-sedan-silver"
                  alt="Ilustrasi mobil di showroom SERVISIN"
                  displayWidth={355}
                  className="max-w-full drop-shadow-[0_14px_24px_rgba(2,18,22,0.65)]"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Panel Kanan: Form Masuk yang Bersih, Terstruktur, & Proporsional */}
        <section className="flex flex-col justify-center bg-linear-to-b from-surface via-surface to-[#f7fafa] px-5 py-7 sm:px-10 sm:py-10 lg:px-12 xl:px-14">
          <div className="mx-auto w-full max-w-[400px]">
            {/* Banner Brand Khusus Mobile & Tablet (< lg) */}
            <div className="login-showroom-bg relative mb-6 overflow-hidden rounded-[18px] px-4 py-4 text-white shadow-[0_12px_28px_-10px_rgb(7_42_48/0.35)] lg:hidden">
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AssetImage id="servisin-mark-light" alt="SERVISIN" displayWidth={46} className="shrink-0" priority />
                  <div className="leading-none">
                    <p className="font-heading text-lg font-extrabold tracking-tight text-white">SERVISIN</p>
                    <p className="mt-0.5 text-[11px] text-white/75">Manajemen Bengkel Mobil</p>
                  </div>
                </div>
                <AssetImage
                  id="vehicle-sedan-silver"
                  alt=""
                  displayWidth={102}
                  className="shrink-0 opacity-95"
                  priority
                />
              </div>
            </div>

            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/25 bg-teal-soft/80 px-2.5 py-1 text-[11px] font-bold text-teal-strong">
                <ShieldCheck className="size-3.5" aria-hidden />
                Portal Karyawan Bengkel
              </span>
              <h1 className="mt-3 font-heading text-[26px] leading-tight font-extrabold tracking-tight text-ink sm:text-[30px]">
                Masuk ke SERVISIN
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Kelola operasional bengkel dengan lebih mudah, cepat, dan terstruktur.
              </p>
            </div>

            <LoginForm next={nextPath} />

            {/* Footer Keamanan Ringkas */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-4 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="size-1.5 rounded-full bg-teal" aria-hidden />
                Hak akses Admin & Kasir
              </span>
              <span className="font-medium">Sesi terenkripsi & aman</span>
            </div>

            {showDemo && (
              <div className="mt-5 rounded-control border border-dashed border-teal/50 bg-teal-soft/60 p-3.5 text-xs">
                <p className="mb-1.5 font-bold text-teal-strong">Akun demo (development)</p>
                <ul className="flex flex-col gap-1 text-ink">
                  {DEMO_ACCOUNTS.map((account) => (
                    <li key={account.email} className="flex flex-wrap gap-x-2">
                      <span className="w-11 font-semibold">{account.role}</span>
                      <span className="font-mono">{account.email}</span>
                      <span className="font-mono text-muted">/ {account.password}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
