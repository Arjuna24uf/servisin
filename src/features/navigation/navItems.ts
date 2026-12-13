/**
 * Daftar menu sidebar (urutan sesuai PRD 2.4) beserta role yang boleh membuka.
 * Satu sumber kebenaran: sidebar memakai ini untuk menyembunyikan menu, dan
 * halaman memakai `rolesForPath` untuk menolak akses di server.
 */

import type { Role } from "@/server/auth/roles";

/** Nama ikon Lucide yang dipakai di sidebar. */
export type NavIcon = "home" | "users" | "clipboard" | "wallet" | "package" | "chart" | "sort" | "settings";

/** Satu item menu. */
export type NavItem = { href: string; label: string; shortLabel: string; icon: NavIcon; roles: readonly Role[] };

const ALL_ROLES: readonly Role[] = ["ADMIN", "KASIR"];
const ADMIN_ONLY: readonly Role[] = ["ADMIN"];

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/beranda", label: "Beranda", shortLabel: "Beranda", icon: "home", roles: ALL_ROLES },
  { href: "/pelanggan", label: "Pelanggan & Kendaraan", shortLabel: "Pelanggan", icon: "users", roles: ALL_ROLES },
  { href: "/work-order", label: "Work Order (WO)", shortLabel: "Work Order", icon: "clipboard", roles: ALL_ROLES },
  { href: "/kasir", label: "Kasir / Transaksi", shortLabel: "Kasir", icon: "wallet", roles: ALL_ROLES },
  { href: "/gudang", label: "Gudang (Sparepart & Jasa)", shortLabel: "Gudang", icon: "package", roles: ALL_ROLES },
  { href: "/laporan", label: "Laporan", shortLabel: "Laporan", icon: "chart", roles: ADMIN_ONLY },
  { href: "/lab-bubble-sort", label: "Lab Bubble Sort", shortLabel: "Lab Bubble Sort", icon: "sort", roles: ALL_ROLES },
  { href: "/pengaturan", label: "Pengaturan", shortLabel: "Pengaturan", icon: "settings", roles: ADMIN_ONLY },
];

/**
 * Menu yang boleh dilihat sebuah role.
 */
export function navItemsForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

/** Menu yang tampil langsung di navigasi bawah HP (sisanya masuk "Lainnya"). */
export const MOBILE_PRIMARY_HREFS: readonly string[] = ["/beranda", "/pelanggan", "/work-order", "/kasir"];

/**
 * Bagi menu (yang sudah difilter per role) untuk navigasi bawah HP:
 * `primary` tampil langsung, `more` masuk lembar "Lainnya".
 */
export function splitMobileNav(items: NavItem[]): { primary: NavItem[]; more: NavItem[] } {
  return {
    primary: items.filter((item) => MOBILE_PRIMARY_HREFS.includes(item.href)),
    more: items.filter((item) => !MOBILE_PRIMARY_HREFS.includes(item.href)),
  };
}

/**
 * Role yang boleh membuka sebuah halaman menu.
 *
 * @throws Error bila path tidak terdaftar (salah ketik saat coding).
 */
export function rolesForPath(href: string): Role[] {
  const item = NAV_ITEMS.find((nav) => nav.href === href);
  if (!item) throw new Error(`Menu ${href} tidak terdaftar di NAV_ITEMS`);
  return [...item.roles];
}

/**
 * Apakah menu `href` sedang aktif untuk `pathname`.
 */
export function isNavActive(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
