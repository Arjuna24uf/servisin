"use client";

import { Bell, Search } from "lucide-react";
import Link from "next/link";
import { AssetImage } from "@/components/AssetImage";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useToast } from "@/components/ui/Toast";
import type { Role } from "@/server/auth/roles";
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
 * Header atas: logo (khusus HP, karena sidebar tidak tampil), pencarian
 * global, notifikasi, dan profil + role.
 */
export function Header({ user }: HeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();
  const isNarrow = useIsNarrow();

  useEffect(() => {
    /** Pintasan Ctrl+K / Cmd+K untuk langsung mengetik di kolom cari. */
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/95 px-4 shadow-[0_1px_3px_rgb(13_59_64/0.04)] backdrop-blur md:px-6 xl:px-8">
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
          className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-canvas/85 px-3.5 transition-colors focus-within:border-teal focus-within:bg-surface focus-within:ring-2 focus-within:ring-teal/15 md:h-11 md:max-w-md xl:max-w-lg"
        >
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <label htmlFor="cari-global" className="sr-only">
            Cari plat, pelanggan, atau WO
          </label>
          <input
            ref={searchRef}
            id="cari-global"
            name="q"
            type="search"
            placeholder={isNarrow ? "Cari plat / WO..." : "Cari plat, pelanggan, atau WO..."}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-placeholder focus-visible:outline-none"
          />
          <kbd className="hidden shrink-0 rounded-[6px] border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted shadow-2xs lg:inline">
            Ctrl + K
          </kbd>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => showToast("Belum ada notifikasi baru.", "info")}
            className="grid size-11 place-items-center rounded-full border border-border/80 bg-surface text-ink transition-colors hover:border-border-strong hover:bg-canvas"
            aria-label="Notifikasi"
            title="Notifikasi"
          >
            <Bell className="size-[18px]" aria-hidden />
          </button>
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </div>
      </div>
    </header>
  );
}
