import type { ReactNode } from "react";
import { AssetImage } from "@/components/AssetImage";

type EmptyStateProps = {
  /** id aset ilustrasi (harus berstatus disetujui). */
  illustration: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

/**
 * Tampilan saat data masih kosong: ilustrasi, penjelasan, dan 1–2 aksi.
 */
export function EmptyState({ illustration, title, description, actions }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
      <AssetImage id={illustration} alt="" displayWidth={160} />
      <h3 className="font-heading text-lg font-bold text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-muted">{description}</p>
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
