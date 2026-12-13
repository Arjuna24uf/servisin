"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AssetImage } from "@/components/AssetImage";
import { isNavActive, type NavItem } from "@/features/navigation/navItems";
import { NavIcon } from "./NavIcon";

/** Menu yang dipisah garis dari menu di atasnya (sesuai referensi UI). */
const SEPARATED_HREFS = new Set(["/pengaturan"]);

/**
 * Logo horizontal: ikon mobil + tulisan SERVISIN + keterangan.
 * Di tablet (sidebar ringkas) hanya ikonnya yang tampil.
 */
function SidebarBrand() {
  return (
    <Link href="/beranda" aria-label="SERVISIN, ke Beranda" className="flex items-center justify-center gap-2.5 rounded-control xl:justify-start">
      <AssetImage id="servisin-mark-light" alt="" displayWidth={56} className="shrink-0" priority />
      <span className="hidden leading-none xl:block">
        <span className="block font-heading text-[22px] font-extrabold tracking-tight text-white">SERVISIN</span>
        <span className="mt-1 block text-[11px] font-medium text-white/75">Manajemen Bengkel Mobil</span>
      </span>
    </Link>
  );
}

/**
 * Ilustrasi mobil di dasar sidebar: berdiri di "lantai" dengan bayangan ban
 * dan sorot cahaya di belakangnya. Hanya di desktop yang cukup tinggi supaya
 * tidak menabrak menu.
 */
function SidebarShowroom() {
  return (
    <div className="sidebar-showroom relative mt-auto hidden h-[200px] shrink-0 overflow-hidden xl:[@media(min-height:760px)]:block" aria-hidden>
      {/* garis tepi lantai */}
      <span className="absolute inset-x-6 bottom-[45px] h-px bg-linear-to-r from-transparent via-white/30 to-transparent" />
      {/* bayangan di bawah mobil: lebar & lembut, lalu inti gelap tepat di bawah ban */}
      <span className="absolute bottom-[34px] left-1/2 h-6 w-[86%] -translate-x-1/2 rounded-[50%] bg-navy/80 blur-lg" />
      <span className="absolute bottom-[42px] left-1/2 h-2 w-[70%] -translate-x-1/2 rounded-[50%] bg-navy blur-[3px]" />
      <div className="absolute inset-x-0 bottom-[24px] flex justify-center">
        <AssetImage id="vehicle-sedan-silver" alt="" displayWidth={292} className="max-w-none" />
      </div>
    </div>
  );
}

/**
 * Sidebar teal untuk tablet & desktop. Tablet (768–1279px): ringkas, hanya
 * ikon dengan tooltip. Desktop (≥ 1280px): ikon + teks + ilustrasi mobil.
 * Di HP sidebar diganti navigasi bawah (BottomNav).
 */
export function Sidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama" className="flex min-h-full flex-col text-white">
      <div className="px-2 pt-6 pb-7 xl:px-5">
        <SidebarBrand />
      </div>

      <ul className="flex flex-col gap-1 px-3">
        {items.map((item) => {
          const active = isNavActive(item.href, pathname);
          return (
            <li key={item.href} className={SEPARATED_HREFS.has(item.href) ? "mt-3 border-t border-white/15 pt-3" : undefined}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                className={[
                  "flex h-11 items-center justify-center gap-3 rounded-control text-sm font-medium transition-colors xl:justify-start xl:px-3",
                  active ? "bg-teal-strong text-white shadow-md shadow-navy/30" : "text-white/85 hover:bg-white/10 hover:text-white",
                ].join(" ")}
              >
                <NavIcon name={item.icon} className="size-5 shrink-0" />
                <span className="hidden min-w-0 truncate xl:block" aria-hidden>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <SidebarShowroom />
    </nav>
  );
}
