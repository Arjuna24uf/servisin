"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/features/auth/actions";
import { ROLE_LABEL, type Role } from "@/server/auth/roles";

/**
 * Inisial nama untuk avatar, mis. "Raka Aditya" -> "RA".
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const initials = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return initials.toUpperCase();
}

/**
 * Avatar + nama + role pengguna, dengan dropdown berisi tombol Keluar.
 */
export function UserMenu({ name, email, role }: { name: string; email: string; role: Role }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    /** Tutup menu saat klik di luar atau tekan Esc. */
    const handlePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-control px-1.5 py-1 hover:bg-neutral-soft"
      >
        <span className="grid size-9 place-items-center rounded-full bg-primary text-sm font-bold text-white">{getInitials(name)}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-ink">{name}</span>
          <span className="block text-xs text-muted">{ROLE_LABEL[role]}</span>
        </span>
        <ChevronDown className="size-4 text-muted" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-60 rounded-control border border-border bg-surface p-1.5 shadow-card">
          <div className="border-b border-border px-3 py-2.5">
            <p className="text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <form action={logoutAction}>
            <button type="submit" role="menuitem" className="mt-1 flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium text-danger-strong hover:bg-danger-soft">
              <LogOut className="size-4" aria-hidden />
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
