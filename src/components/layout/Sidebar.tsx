"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
    <div className="sidebar-showroom relative mt-auto hidden h-[176px] shrink-0 overflow-hidden xl:[@media(min-height:760px)]:block" aria-hidden>
      {/* garis tepi lantai showroom */}
      <span className="absolute inset-x-5 bottom-[38px] h-px bg-linear-to-r from-transparent via-white/25 to-transparent" />
      {/* bayangan di bawah mobil: lebar & lembut, lalu inti gelap tepat di bawah ban */}
      <span className="absolute bottom-[28px] left-1/2 h-5 w-[80%] -translate-x-1/2 rounded-[50%] bg-navy/75 blur-lg" />
      <span className="absolute bottom-[35px] left-1/2 h-2 w-[64%] -translate-x-1/2 rounded-[50%] bg-navy/90 blur-[3px]" />
      <div className="absolute inset-x-3 bottom-[20px] flex justify-center">
        <AssetImage id="vehicle-sedan-silver" alt="" displayWidth={232} className="max-w-full" />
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
  const [optimistic, setOptimistic] = useState<{ from: string; href: string } | null>(null);
  const effectivePath = optimistic && optimistic.from === pathname ? optimistic.href : pathname;

  return (
    <nav aria-label="Menu utama" className="flex min-h-full flex-col text-white">
      <div className="px-2 pt-6 pb-7 xl:px-5">
        <SidebarBrand />
      </div>

      <ul className="flex flex-col gap-1 px-3">
        {items.map((item) => {
          const active = isNavActive(item.href, effectivePath);
          return (
            <li key={item.href} className={SEPARATED_HREFS.has(item.href) ? "mt-3 border-t border-white/15 pt-3" : undefined}>
              <Link
                href={item.href}
                prefetch
                onClick={() => {
                  if (!isNavActive(item.href, pathname)) {
                    setOptimistic({ from: pathname, href: item.href });
                  }
                }}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                className={[
                  "group relative flex h-11 items-center justify-center gap-3 rounded-control text-sm font-medium transition-all duration-150 xl:justify-start xl:px-3.5",
                  active
                    ? "bg-linear-to-r from-[#15938b] to-[#117a76] font-semibold text-white shadow-[0_6px_16px_-3px_rgb(4_28_32/0.48)] ring-1 ring-white/20 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-[#ffad4d]"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                ].join(" ")}
              >
                <NavIcon
                  name={item.icon}
                  className={[
                    "size-5 shrink-0 transition-transform duration-150",
                    active ? "scale-105 text-white" : "group-hover:scale-105",
                  ].join(" ")}
                />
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
