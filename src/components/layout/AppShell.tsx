"use client";

import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { navItemsForRole } from "@/features/navigation/navItems";
import type { Role } from "@/server/auth/roles";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

type AppShellProps = { user: { name: string; email: string; role: Role }; children: ReactNode };

/**
 * Kerangka halaman setelah login: sidebar (desktop/tablet), drawer (mobile),
 * header, dan area konten.
 */
export function AppShell({ user, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const items = navItemsForRole(user.role);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [drawerOpen]);

  return (
    <ToastProvider>
      <div className="flex min-h-dvh">
        <aside className="bg-sidebar hidden w-20 shrink-0 md:block lg:w-[268px]">
          <div className="sticky top-0 h-dvh overflow-y-auto [scrollbar-width:thin]">
            <Sidebar items={items} variant="rail" />
          </div>
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-navy/50" onClick={() => setDrawerOpen(false)} aria-label="Tutup menu" />
            <div className="bg-sidebar relative h-full w-72 max-w-[85vw] overflow-y-auto shadow-2xl">
              <button type="button" onClick={() => setDrawerOpen(false)} className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-control text-white hover:bg-white/10" aria-label="Tutup menu">
                <X className="size-5" aria-hidden />
              </button>
              <Sidebar items={items} variant="drawer" onNavigate={() => setDrawerOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <Header user={user} onOpenMenu={() => setDrawerOpen(true)} />
          <main id="konten" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
