/**
 * Pilih ilustrasi sparepart berdasarkan kategori (aset yang sudah disetujui).
 */

const CATEGORY_ASSET: Record<string, string> = {
  oli: "engine-oil",
  filter: "oil-filter",
  "filter udara": "air-filter",
  rem: "brake-disc",
  kelistrikan: "car-battery",
  pengapian: "spark-plug",
  ban: "car-tire",
  "kaki-kaki": "shock-absorber",
  lampu: "headlight-bulb",
};

/**
 * id aset untuk sebuah sparepart. Nama dicek dulu untuk kasus khusus
 * (filter udara, lampu), lalu kategori, lalu gambar umum.
 */
export function sparepartAssetId(name: string, category: string): string {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("filter udara")) return CATEGORY_ASSET["filter udara"];
  if (lowerName.includes("lampu") || lowerName.includes("bohlam")) return CATEGORY_ASSET.lampu;
  if (lowerName.includes("cakram") || lowerName.includes("kampas")) return CATEGORY_ASSET.rem;
  return CATEGORY_ASSET[category.toLowerCase()] ?? "toolbox";
}
