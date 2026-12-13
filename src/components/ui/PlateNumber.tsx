import { formatPlateNumber } from "@/domain/validation";
import { cx } from "@/lib/cx";

/**
 * Plat nomor kendaraan bergaya plat asli (putih, bingkai hitam, font mono).
 */
export function PlateNumber({ value, className }: { value: string; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-[5px] border-2 border-ink bg-white px-1.5 py-px font-mono text-[13px] font-bold tracking-wide whitespace-nowrap text-ink",
        className,
      )}
    >
      {formatPlateNumber(value) ?? value}
    </span>
  );
}
