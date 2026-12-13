"use client";

import { Bell, ClipboardList, Package, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AssetImage } from "@/components/AssetImage";
import type { Role } from "@/server/auth/roles";
import { CommandPalette } from "./CommandPalette";
import { UserMenu } from "./UserMenu";

type HeaderProps = { user: { name: string; email: string; role: Role } };

const NARROW_QUERY = "(max-width: 639px)";

/**
 * Daftarkan pemantau perubahan lebar layar (untuk useSyncExternalStore).
 */
function subscribeNarrow(onChange: () => void): () => void {
  const media = window.matchMedia(NARROW_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Apakah layar sedang sempit (HP). Di server dianggap tidak sempit.
 */
function useIsNarrow(): boolean {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false,
  );
}

/**
 * Header atas: logo (khusus HP), pencarian global + Command Palette (Ctrl+K),
 * pusat pintasan notifikasi, dan profil + role.
 */
export function Header({ user }: HeaderProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const isNarrow = useIsNarrow();

  useEffect(() => {
    /** Pintasan Ctrl+K / Cmd+K untuk membuka Command Palette pencarian cepat. */
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [notifOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/90 px-4 shadow-[0_1px_3px_rgb(13_59_64/0.04)] backdrop-blur-md md:px-6 xl:px-8">
        {/* Lebar maksimal sama dengan konten halaman supaya sejajar di layar lebar. */}
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-2 sm:gap-3 md:h-16">
          <Link
            href="/beranda"
            aria-label="SERVISIN, ke Beranda"
            className="grid h-11 shrink-0 place-items-center rounded-control md:hidden"
          >
            <AssetImage id="servisin-mark" alt="" displayWidth={40} priority />
          </Link>

          <form
            action="/pelanggan"
            role="search"
            className="group flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-canvas/85 px-3.5 transition-all hover:border-teal/55 hover:bg-surface focus-within:border-teal focus-within:bg-surface focus-within:ring-2 focus-within:ring-teal/15 md:h-11 md:max-w-md xl:max-w-lg"
          >
            <Search className="size-4 shrink-0 text-muted group-hover:text-teal-strong" aria-hidden />
            <label htmlFor="cari-global" className="sr-only">
              Cari plat, pelanggan, atau WO
            </label>
            <input
              id="cari-global"
              name="q"
              type="search"
              readOnly
              onClick={() => setPaletteOpen(true)}
              placeholder={isNarrow ? "Cari plat / WO..." : "Cari plat, pelanggan, atau WO..."}
              className="min-w-0 flex-1 cursor-pointer bg-transparent text-sm outline-none placeholder:text-placeholder focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden shrink-0 items-center gap-1 rounded-[6px] border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] font-semibold text-muted shadow-2xs transition-colors hover:border-teal hover:text-teal-strong lg:inline-flex"
            >
              Ctrl + K
            </button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                className="relative grid size-11 place-items-center rounded-full border border-border/80 bg-surface text-ink transition-all hover:border-teal/50 hover:bg-teal-soft/40 hover:text-teal-strong"
                aria-label="Notifikasi"
                title="Pintasan Pemantauan"
              >
                <Bell className="size-[18px]" aria-hidden />
                <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-cta-orange ring-2 ring-surface" aria-hidden />
              </button>

              {notifOpen && (
                <div className="animate-panel-rise absolute right-0 mt-2 w-72 overflow-hidden rounded-card border border-border bg-surface shadow-[0_18px_40px_-10px_rgb(13_59_64/0.22)]">
                  <div className="flex items-center justify-between border-b border-border bg-canvas/70 px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                      <Sparkles className="size-3.5 text-cta-orange" aria-hidden />
                      Pantauan Cepat
                    </span>
                    <span className="rounded-full bg-teal-soft px-2 py-0.5 text-[10px] font-bold text-teal-strong">
                      Aktif
                    </span>
                  </div>
                  <div className="flex flex-col divide-y divide-border/70 p-1.5 text-xs">
                    <Link
                      href="/work-order"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 rounded-[10px] p-2.5 transition-colors hover:bg-canvas"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-orange-soft text-orange-strong">
                        <ClipboardList className="size-4" aria-hidden />
                      </span>
                      <div>
                        <p className="font-bold text-ink">Antrean & Tunggu ACC</p>
                        <p className="mt-0.5 text-muted">Cek Work Order yang perlu persetujuan pelanggan.</p>
                      </div>
                    </Link>
                    <Link
                      href="/gudang"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 rounded-[10px] p-2.5 transition-colors hover:bg-canvas"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-danger-soft text-danger-strong">
                        <Package className="size-4" aria-hidden />
                      </span>
                      <div>
                        <p className="font-bold text-ink">Peringatan Stok Menipis</p>
                        <p className="mt-0.5 text-muted">Tinjau sparepart di bawah batas minimum gudang.</p>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <UserMenu name={user.name} email={user.email} role={user.role} />
          </div>
        </div>
      </header>

      <CommandPalette open={paletteOpen} role={user.role} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
