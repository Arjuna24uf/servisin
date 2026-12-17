"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { navItemsForRole } from "@/features/navigation/navItems";
import type { Role } from "@/server/auth/roles";
import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { NavigationProgress } from "./NavigationProgress";
import { Sidebar } from "./Sidebar";

type AppShellProps = { user: { name: string; email: string; role: Role }; children: ReactNode };

/**
 * Kerangka halaman setelah login.
 * - HP (< 768px): header + konten + navigasi bawah.
 * - Tablet (768–1279px): sidebar ringkas (ikon) + header + konten.
 * - Desktop (≥ 1280px): sidebar penuh + header + konten.
 * Menyembunyikan menu hanya soal tampilan; hak akses tetap dicek di server.
 */
export function AppShell({ user, children }: AppShellProps) {
  const items = navItemsForRole(user.role);

  return (
    <ToastProvider>
      <NavigationProgress />
      <div className="flex min-h-dvh">
        <aside className="bg-sidebar hidden w-20 shrink-0 md:block xl:w-[268px]">
          <div className="sticky top-0 h-dvh overflow-y-auto [scrollbar-width:thin]">
            <Sidebar items={items} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header user={user} />
          {/* Di HP, jarak bawah = tinggi navigasi bawah (64px) + area aman + 24px. */}
          <main id="konten" className="flex-1 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+88px)] md:px-6 md:py-6 xl:px-8">
            {children}
          </main>
        </div>
      </div>
      <BottomNav items={items} />
    </ToastProvider>
  );
}
