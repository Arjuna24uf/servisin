import Image from "next/image";
import { getAsset } from "@/lib/assets";
import { cx } from "@/lib/cx";

type AssetImageProps = {
  /** id aset di asset-manifest.json */
  id: string;
  /** Teks alternatif. Kosongkan ("") bila gambar hanya hiasan. */
  alt: string;
  /** Lebar tampil maksimal dalam piksel CSS (tinggi menyesuaikan rasio). */
  displayWidth: number;
  className?: string;
  priority?: boolean;
};

/**
 * Gambar ilustrasi dari aset yang sudah disetujui. Selalu `object-contain`
 * supaya objek tidak terpotong dan rasionya terjaga.
 */
export function AssetImage({ id, alt, displayWidth, className, priority }: AssetImageProps) {
  const asset = getAsset(id);
  return (
    <Image
      src={asset.src}
      alt={alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      sizes={`${displayWidth}px`}
      style={{ width: displayWidth, height: "auto", maxWidth: "100%" }}
      className={cx("object-contain", className)}
    />
  );
}
