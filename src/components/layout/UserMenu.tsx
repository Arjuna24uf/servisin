"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/features/auth/actions";
import { getInitials } from "@/lib/initials";
import { ROLE_LABEL, type Role } from "@/server/auth/roles";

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
        aria-label={`Akun ${name} (${ROLE_LABEL[role]})`}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 hover:bg-neutral-soft"
      >
        <span className="grid size-10 place-items-center rounded-full bg-primary text-sm font-bold text-white">{getInitials(name)}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-ink">{name}</span>
          <span className="block text-xs text-muted">{ROLE_LABEL[role]}</span>
        </span>
        <ChevronDown className="hidden size-4 text-muted sm:block" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-60 rounded-control border border-border bg-surface p-1.5 shadow-card">
          <div className="border-b border-border px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-ink">{name}</p>
              <span className="shrink-0 rounded-full bg-teal-soft px-2 py-0.5 text-[11px] font-semibold text-teal-strong">{ROLE_LABEL[role]}</span>
            </div>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <form action={logoutAction}>
            <button type="submit" role="menuitem" className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-sm font-medium text-danger-strong hover:bg-danger-soft">
              <LogOut className="size-4" aria-hidden />
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
