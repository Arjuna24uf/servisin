"use client";

import { useId, useState } from "react";
import { cx } from "@/lib/cx";

/** Satu titik grafik (teks sudah diformat di server). */
export type SparkPoint = { key: string; dateLabel: string; valueLabel: string; value: number };

/** Ruang atas/bawah (dalam satuan viewBox 0–100) supaya garis tidak terpotong. */
const PADDING_Y = 12;

/**
 * Posisi tiap titik dalam satuan viewBox 0–100 (x kiri→kanan, y atas→bawah).
 */
function toCoordinates(points: SparkPoint[]): { x: number; y: number }[] {
  const max = Math.max(...points.map((point) => point.value), 1);
  const lastIndex = Math.max(points.length - 1, 1);
  return points.map((point, index) => ({
    x: (index / lastIndex) * 100,
    y: 100 - PADDING_Y - (point.value / max) * (100 - PADDING_Y * 2),
  }));
}

/**
 * Grafik garis mini omzet 7 hari (seperti di kartu Omzet pada referensi UI).
 * Arahkan kursor atau fokus keyboard ke grafik untuk melihat nilai tiap hari.
 */
export function RevenueSparkline({ points, className }: { points: SparkPoint[]; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const gradientId = `spark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const coords = toCoordinates(points);
  const line = coords.map((coord) => `${coord.x},${coord.y}`).join(" ");
  const area = `0,100 ${line} 100,100`;
  const last = coords[coords.length - 1];
  const shown = active;

  return (
    <figure className={cx("relative", className)} onPointerLeave={() => setActive(null)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-success)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-success)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#${gradientId})`} />
        <polyline points={line} fill="none" stroke="var(--color-success)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* Titik akhir (hari terpilih) dan titik yang sedang disorot, digambar sebagai HTML agar tetap bulat. */}
      {last && <span className="absolute size-2 -translate-1/2 rounded-full bg-success ring-2 ring-surface" style={{ left: `${last.x}%`, top: `${last.y}%` }} aria-hidden />}
      {shown !== null && (
        <span className="absolute size-2.5 -translate-1/2 rounded-full bg-success ring-2 ring-surface" style={{ left: `${coords[shown].x}%`, top: `${coords[shown].y}%` }} aria-hidden />
      )}

      <div className="absolute inset-0 flex">
        {points.map((point, index) => (
          <span
            key={point.key}
            role="img"
            tabIndex={0}
            aria-label={`${point.dateLabel}: ${point.valueLabel}`}
            onPointerEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            className="h-full flex-1 cursor-default rounded-[4px] outline-offset-0"
          />
        ))}
      </div>

      {shown !== null && (
        <span
          role="tooltip"
          className={cx(
            "pointer-events-none absolute bottom-full z-20 mb-1.5 rounded-[8px] bg-navy px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg",
            coords[shown].x > 60 ? "right-0" : coords[shown].x < 40 ? "left-0" : "left-1/2 -translate-x-1/2",
          )}
        >
          <strong className="block text-[13px]">{points[shown].valueLabel}</strong>
          <span className="text-white/75">{points[shown].dateLabel}</span>
        </span>
      )}
      <figcaption className="sr-only">Omzet 7 hari terakhir. Fokuskan grafik untuk mendengar nilai tiap hari.</figcaption>
    </figure>
  );
}
