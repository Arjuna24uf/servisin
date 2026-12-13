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
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/70 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:h-[72px] lg:px-8">
      <button type="button" onClick={onOpenMenu} className="grid size-10 shrink-0 place-items-center rounded-control text-ink hover:bg-neutral-soft md:hidden" aria-label="Buka menu">
        <Menu className="size-5" aria-hidden />
      </button>

      <form action="/pelanggan" role="search" className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-border bg-surface px-4 shadow-sm focus-within:border-teal md:max-w-md lg:h-11 lg:max-w-lg">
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
        <kbd className="hidden shrink-0 rounded-[6px] border border-border bg-canvas px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted lg:inline">Ctrl + K</kbd>
      </form>

      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => showToast("Belum ada notifikasi baru.", "info")}
          className="grid size-10 place-items-center rounded-full border border-border bg-surface text-ink shadow-sm hover:bg-neutral-soft"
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
