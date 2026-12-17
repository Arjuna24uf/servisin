"use client";

import { LayoutGrid, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isNavActive, splitMobileNav, type NavItem } from "@/features/navigation/navItems";
import { cx } from "@/lib/cx";
import { NavIcon } from "./NavIcon";

/** Kelas tombol di navigasi bawah: area sentuh penuh setinggi bar (≥ 56px). */
const TAB_CLASS = "relative flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-xs font-semibold tracking-tight whitespace-nowrap transition-colors";

/**
 * Garis kecil di atas tab yang aktif (penanda selain warna).
 */
function ActiveMark() {
  return <span className="absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-b-full bg-teal-strong" aria-hidden />;
}

/**
 * Lembar "Lainnya" yang muncul dari bawah, berisi menu selain 4 menu utama.
 * Isinya sudah difilter per role (kasir tidak melihat Laporan & Pengaturan).
 */
function MoreSheet({ items, pathname, onClose }: { items: NavItem[]; pathname: string; onClose: () => void }) {
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    firstLinkRef.current?.focus();
    /** Tutup dengan tombol Esc. */
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu lainnya">
      <button type="button" className="absolute inset-0 bg-navy/50" onClick={onClose} aria-label="Tutup menu lainnya" tabIndex={-1} />
      <div className="absolute inset-x-0 bottom-0 rounded-t-card bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-2xl">
        <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-border-strong" aria-hidden />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-ink">Menu lainnya</h2>
          <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-control text-muted hover:bg-neutral-soft" aria-label="Tutup">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {items.map((item, index) => {
            const active = isNavActive(item.href, pathname);
            return (
              <li key={item.href}>
                <Link
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-14 items-center gap-3 rounded-control border px-3.5 text-sm font-semibold transition-colors",
                    active ? "border-teal-strong bg-teal-soft text-teal-strong" : "border-border text-ink hover:bg-canvas",
                  )}
                >
                  <NavIcon name={item.icon} className="size-5 shrink-0" />
                  {item.shortLabel}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/**
 * Navigasi bawah khusus HP (< 768px): Beranda, Pelanggan, Work Order, Kasir,
 * dan Lainnya. Memperhitungkan area aman (garis home iPhone).
 */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [optimistic, setOptimistic] = useState<{ from: string; href: string } | null>(null);
  const effectivePath = optimistic && optimistic.from === pathname ? optimistic.href : pathname;
  const { primary, more } = splitMobileNav(items);
  const moreActive = more.some((item) => isNavActive(item.href, effectivePath));
  const closeMore = useCallback(() => setMoreOpen(false), []);

  return (
    <>
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_color-mix(in_oklab,var(--color-navy)_7%,transparent)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {primary.map((item) => {
            const active = isNavActive(item.href, effectivePath);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch
                  onClick={() => {
                    if (!isNavActive(item.href, pathname)) {
                      setOptimistic({ from: pathname, href: item.href });
                    }
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cx(TAB_CLASS, active ? "text-teal-strong" : "text-muted hover:text-ink")}
                >
                  {active && <ActiveMark />}
                  <NavIcon name={item.icon} className="size-5" />
                  {item.shortLabel}
                </Link>
              </li>
            );
          })}
          {more.length > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                className={cx(TAB_CLASS, "w-full", moreActive ? "text-teal-strong" : "text-muted hover:text-ink")}
              >
                {moreActive && <ActiveMark />}
                <LayoutGrid className="size-5" aria-hidden />
                Lainnya
              </button>
            </li>
          )}
        </ul>
      </nav>
      {moreOpen && <MoreSheet items={more} pathname={pathname} onClose={closeMore} />}
    </>
  );
}
