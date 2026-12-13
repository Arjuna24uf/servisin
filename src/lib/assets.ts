/**
 * Akses aset ilustrasi dari public/assets/asset-manifest.json.
 *
 * Aturan proyek: hanya aset berstatus "disetujui" yang boleh tampil di UI.
 * Bila aset belum disetujui, fungsi ini melempar error sehingga build gagal
 * dan aset tidak bisa terpakai tanpa sengaja.
 */

import manifest from "../../public/assets/asset-manifest.json";

type ManifestEntry = (typeof manifest)[number];

/** Data aset yang dibutuhkan komponen gambar. */
export type AssetInfo = { id: string; src: string; width: number; height: number };

/**
 * Ambil info aset berdasarkan id.
 *
 * @throws Error bila id tidak ada atau aset belum disetujui.
 */
export function getAsset(id: string): AssetInfo {
  const entry: ManifestEntry | undefined = manifest.find((item) => item.id === id);
  if (!entry) throw new Error(`Aset "${id}" tidak ada di asset-manifest.json`);
  if (entry.status !== "disetujui") throw new Error(`Aset "${id}" belum disetujui (status: ${entry.status})`);
  return { id: entry.id, src: entry.path, width: entry.exportSize.w, height: entry.exportSize.h };
}
