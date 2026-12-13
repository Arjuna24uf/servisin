"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AssetImage } from "@/components/AssetImage";
import { isNavActive, type NavItem } from "@/features/navigation/navItems";
import { cx } from "@/lib/cx";
import { NavIcon } from "./NavIcon";

type SidebarProps = {
  items: NavItem[];
  /** "rail" = sidebar desktop/tablet (hanya ikon di tablet), "drawer" = menu mobile. */
  variant: "rail" | "drawer";
  onNavigate?: () => void;
};

/** Menu yang dipisah garis dari menu di atasnya (sesuai referensi UI). */
const SEPARATED_HREFS = new Set(["/pengaturan"]);

/**
 * Logo horizontal: ikon mobil + tulisan SERVISIN + keterangan.
 * Di tablet (mode rail) hanya ikonnya yang tampil.
 */
function SidebarBrand({ isRail, onNavigate }: { isRail: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href="/beranda"
      onClick={onNavigate}
      aria-label="SERVISIN, ke Beranda"
      className={cx("flex items-center gap-2.5 rounded-control", isRail && "md:justify-center lg:justify-start")}
    >
      <AssetImage id="servisin-mark-light" alt="" displayWidth={58} className="shrink-0" priority />
      <span className={cx("leading-none", isRail && "md:hidden lg:block")}>
        <span className="block font-heading text-[22px] font-extrabold tracking-tight text-white">SERVISIN</span>
        <span className="mt-1 block text-[11px] font-medium text-white/75">Manajemen Bengkel Mobil</span>
      </span>
    </Link>
  );
}

/**
 * Ilustrasi mobil di dasar sidebar: berdiri di "lantai" dengan bayangan ban
 * dan sorot cahaya di belakangnya. Disembunyikan di layar yang pendek supaya
 * tidak menabrak menu.
 */
function SidebarShowroom({ className }: { className?: string }) {
  return (
    <div className={cx("sidebar-showroom relative mt-auto h-[200px] shrink-0 overflow-hidden", className)} aria-hidden>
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
 * Sidebar teal: logo, menu (ikon + teks), dan ilustrasi mobil di bawah.
 * Di tablet hanya ikon; nama menu muncul sebagai tooltip.
 */
export function Sidebar({ items, variant, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const isRail = variant === "rail";

  return (
    <nav aria-label="Menu utama" className="flex min-h-full flex-col text-white">
      <div className={cx("px-5 pt-6 pb-7", isRail && "md:px-2 lg:px-5")}>
        <SidebarBrand isRail={isRail} onNavigate={onNavigate} />
      </div>

      <ul className="flex flex-col gap-1 px-3">
        {items.map((item) => {
          const active = isNavActive(item.href, pathname);
          return (
            <li key={item.href} className={cx(SEPARATED_HREFS.has(item.href) && "mt-3 border-t border-white/15 pt-3")}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={isRail ? item.label : undefined}
                aria-label={item.label}
                className={cx(
                  "flex h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors",
                  isRail && "md:justify-center md:px-0 lg:justify-start lg:px-3",
                  active ? "bg-teal-strong text-white shadow-md shadow-navy/30" : "text-white/85 hover:bg-white/10 hover:text-white",
                )}
              >
                <NavIcon name={item.icon} className="size-5 shrink-0" />
                <span className={cx("min-w-0 truncate", isRail && "md:hidden lg:block")} aria-hidden>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <SidebarShowroom className={isRail ? "hidden lg:[@media(min-height:760px)]:block" : "hidden [@media(min-height:760px)]:block"} />
    </nav>
  );
}
