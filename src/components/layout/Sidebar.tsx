"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AssetImage } from "@/components/AssetImage";
import { isNavActive, type NavItem } from "@/features/navigation/navItems";
import { cx } from "@/lib/cx";
import { NavIcon } from "./NavIcon";

type SidebarProps = {
  items: NavItem[];
  /** "rail" = sidebar desktop/tablet (ringkas di tablet), "drawer" = menu mobile. */
  variant: "rail" | "drawer";
  onNavigate?: () => void;
};

/**
 * Sidebar teal gelap. Di tablet (md) hanya ikon, di desktop (lg) ikon + teks.
 */
export function Sidebar({ items, variant, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const isRail = variant === "rail";
  /** Teks disembunyikan pada mode rail di layar tablet. */
  const labelClass = isRail ? "md:sr-only lg:not-sr-only" : "";

  return (
    <nav aria-label="Menu utama" className="flex h-full flex-col bg-primary text-white">
      <div className={cx("flex flex-col gap-1 px-5 pt-6 pb-5", isRail && "md:items-center md:px-2 lg:items-start lg:px-5")}>
        <Link href="/beranda" onClick={onNavigate} className="inline-flex rounded-control" aria-label="SERVISIN, ke Beranda">
          <AssetImage id="servisin-logo-light" alt="" displayWidth={isRail ? 112 : 120} className={cx(isRail && "md:w-14! lg:w-28!")} priority />
        </Link>
        <p className={cx("text-xs text-white/75", labelClass)}>Manajemen Bengkel Mobil</p>
      </div>

      <ul className={cx("flex flex-1 flex-col gap-1 px-3", isRail && "md:px-2 lg:px-3")}>
        {items.map((item) => {
          const active = isNavActive(item.href, pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={isRail ? item.label : undefined}
                className={cx(
                  "flex h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors",
                  isRail && "md:justify-center md:px-0 lg:justify-start lg:px-3",
                  active ? "bg-teal-strong text-white shadow-[inset_3px_0_0_var(--color-orange)]" : "text-white/85 hover:bg-primary-hover hover:text-white",
                )}
              >
                <NavIcon name={item.icon} className="size-5 shrink-0" />
                <span className={labelClass}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className={cx("px-4 pb-6", isRail && "hidden lg:block")} aria-hidden>
        <AssetImage id="vehicle-sedan-silver" alt="" displayWidth={208} className="mx-auto opacity-95" />
      </div>
    </nav>
  );
}
