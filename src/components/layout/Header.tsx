"use client";

import { Bell, Menu, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui/Toast";
import type { Role } from "@/server/auth/roles";
import { UserMenu } from "./UserMenu";

type HeaderProps = { user: { name: string; email: string; role: Role }; onOpenMenu: () => void };

/**
 * Header atas: tombol menu (mobile), pencarian global, notifikasi, profil.
 */
export function Header({ user, onOpenMenu }: HeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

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
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onOpenMenu} className="grid size-10 place-items-center rounded-control text-ink hover:bg-neutral-soft md:hidden" aria-label="Buka menu">
        <Menu className="size-5" aria-hidden />
      </button>

      <form action="/pelanggan" role="search" className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-control border border-border bg-canvas px-3 focus-within:border-teal md:max-w-md">
        <Search className="size-4 shrink-0 text-muted" aria-hidden />
        <label htmlFor="cari-global" className="sr-only">
          Cari plat, pelanggan, atau WO
        </label>
        <input
          ref={searchRef}
          id="cari-global"
          name="q"
          type="search"
          placeholder="Cari plat, pelanggan, atau WO..."
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-placeholder focus-visible:outline-none"
        />
        <kbd className="hidden rounded border border-border bg-surface px-1.5 font-mono text-[11px] text-muted lg:inline">Ctrl K</kbd>
      </form>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => showToast("Belum ada notifikasi baru.", "info")}
          className="grid size-10 place-items-center rounded-control text-ink hover:bg-neutral-soft"
          aria-label="Notifikasi"
          title="Notifikasi"
        >
          <Bell className="size-5" aria-hidden />
        </button>
        <UserMenu name={user.name} email={user.email} role={user.role} />
      </div>
    </header>
  );
}
