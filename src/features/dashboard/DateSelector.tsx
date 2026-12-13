"use client";

import { CalendarDays } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { validateField } from "@/domain/validation";
import { cx } from "@/lib/cx";

type DateSelectorProps = { value: string; max: string; label: string };

/**
 * Pemilih tanggal Beranda. Mengubah `?tanggal=` di URL sehingga data dihitung
 * ulang di server untuk tanggal tersebut.
 */
export function DateSelector({ value, max, label }: DateSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  /** Pindah ke tanggal baru (abaikan isian yang formatnya salah). */
  const handleChange = (next: string) => {
    if (!validateField("isoDate", next).valid) return;
    startTransition(() => router.push(next === max ? pathname : `${pathname}?tanggal=${next}`));
  };

  return (
    <label
      className={cx(
        "relative flex h-11 cursor-pointer items-center gap-2 rounded-control border border-border/90 bg-surface px-3.5 text-sm font-semibold text-ink shadow-2xs transition-colors hover:border-teal/60 hover:bg-teal-soft/20",
        pending && "opacity-60",
      )}
    >
      <CalendarDays className="size-4.5 text-teal-strong" aria-hidden />
      <span className="whitespace-nowrap">{label}</span>
      <span className="sr-only">Pilih tanggal</span>
      <input
        type="date"
        value={value}
        max={max}
        onChange={(event) => handleChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
        aria-label="Pilih tanggal data Beranda"
      />
    </label>
  );
}
