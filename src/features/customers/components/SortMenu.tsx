"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

/** Satu pilihan urutan (URL sudah dihitung di server). */
export type SortMenuOption = { key: string; label: string; href: string; active: boolean };

type SortMenuProps = {
  options: SortMenuOption[];
  currentLabel: string;
  order: "asc" | "desc";
  /** URL untuk membalik arah urutan kolom yang aktif. */
  toggleHref: string;
  /** Arah saat ini dalam kata-kata, mis. "A–Z" atau "terbaru dulu". */
  orderText: string;
};

/**
 * Pilihan urutan ringkas untuk HP & tablet: satu tombol menu + satu tombol
 * balik arah. Memakai `<details>` sehingga tetap bisa dibuka tanpa JavaScript;
 * JavaScript hanya menambah: tutup saat klik di luar atau tekan Esc.
 */
export function SortMenu({ options, currentLabel, order, toggleHref, orderText }: SortMenuProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    /** Tutup menu bila klik/ketuk terjadi di luar menu. */
    const closeOnOutside = (event: PointerEvent) => {
      if (detailsRef.current?.open && !detailsRef.current.contains(event.target as Node)) detailsRef.current.open = false;
    };
    /** Tutup menu dengan tombol Esc dan kembalikan fokus ke tombolnya. */
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && detailsRef.current?.open) {
        detailsRef.current.open = false;
        detailsRef.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const OrderIcon = order === "asc" ? ArrowUp : ArrowDown;

  return (
    <div className="flex items-center gap-2 lg:hidden">
      {/* key: menu tertutup lagi setelah urutan berganti. */}
      <details key={`${currentLabel}-${order}`} ref={detailsRef} className="group relative min-w-0">
        <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm text-ink hover:bg-neutral-soft [&::-webkit-details-marker]:hidden">
          <ArrowUpDown className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="text-muted">Urut:</span>
          <span className="truncate font-semibold">{currentLabel}</span>
          <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="absolute top-full left-0 z-30 mt-1.5 w-56 rounded-control border border-border bg-surface py-1 shadow-lg">
          {options.map((option) => (
            <li key={option.key}>
              <Link
                href={option.href}
                aria-current={option.active ? "true" : undefined}
                className="flex h-11 items-center justify-between gap-3 px-3.5 text-sm text-ink hover:bg-neutral-soft aria-[current]:font-semibold aria-[current]:text-teal-strong"
              >
                {option.label}
                {option.active && <Check className="size-4" aria-hidden />}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <Link
        href={toggleHref}
        aria-label={`Arah urutan: ${orderText}. Ketuk untuk membalik`}
        className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-medium whitespace-nowrap text-ink hover:bg-neutral-soft"
      >
        <OrderIcon className="size-4 text-teal-strong" aria-hidden />
        {/* Di HP kecil cukup ikon; arahnya juga tertulis di bawah daftar. */}
        <span className="hidden sm:inline">{orderText}</span>
      </Link>
    </div>
  );
}
