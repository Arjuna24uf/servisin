/**
 * Validasi input modul Gudang (Sparepart, Jasa, dan Mutasi Stok — Phase 4).
 * Menjamin kode sesuai Regex (SPR-001 / JSA-001) dan stok tidak pernah negatif.
 */

import { StokTidakCukupError, ValidasiError } from "@/domain/errors";
import { assertValidField } from "@/domain/validation";

export type RawSparepartInput = {
  code: string;
  name: string;
  category: string;
  unit: string;
  stock?: string | number;
  minStock: string | number;
  purchasePrice: string | number;
  sellingPrice: string | number;
};

export type ValidatedSparepartInput = {
  code: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minStock: number;
  purchasePrice: number;
  sellingPrice: number;
};

export type RawServiceInput = {
  code: string;
  name: string;
  price: string | number;
  estimatedMinutes: string | number;
  description?: string | null;
};

export type ValidatedServiceInput = {
  code: string;
  name: string;
  price: number;
  estimatedMinutes: number;
  description: string | null;
};

export type StockAdjustmentMode = "MASUK" | "PENYESUAIAN" | "RETUR";

/**
 * Validasi bilangan bulat non-negatif dari input form/server.
 *
 * @throws ValidasiError
 */
function parseNonNegInt(raw: string | number | undefined, field: string, label: string, max = 1_000_000_000): number {
  const text = String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) throw new ValidasiError(`${label} harus berupa angka bulat non-negatif.`, field);
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    throw new ValidasiError(`${label} di luar rentang wajar (0–${max.toLocaleString("id-ID")}).`, field);
  }
  return value;
}

/**
 * Validasi master data sparepart (kode Regex SPR-001, harga bulat Rupiah, stok >= 0).
 *
 * @throws ValidasiError
 */
export function validateSparepartInput(raw: RawSparepartInput, requireInitialStock = true): ValidatedSparepartInput {
  const code = assertValidField("sparepartCode", raw.code ?? "");
  const name = (raw.name ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) {
    throw new ValidasiError("Nama sparepart minimal 2 karakter (maks. 80).", "name");
  }

  const category = (raw.category ?? "").trim().replace(/\s+/g, " ");
  if (category.length < 2 || category.length > 40) {
    throw new ValidasiError("Kategori wajib diisi (2–40 karakter).", "category");
  }

  const unit = (raw.unit ?? "").trim().replace(/\s+/g, " ");
  if (unit.length < 1 || unit.length > 20) {
    throw new ValidasiError("Satuan wajib diisi (contoh: pcs, liter, set).", "unit");
  }

  const stock = requireInitialStock ? parseNonNegInt(raw.stock, "stock", "Stok awal", 100_000) : 0;
  const minStock = parseNonNegInt(raw.minStock, "minStock", "Stok minimum", 100_000);
  const purchasePrice = parseNonNegInt(raw.purchasePrice, "purchasePrice", "Harga beli");
  const sellingPrice = parseNonNegInt(raw.sellingPrice, "sellingPrice", "Harga jual");

  return { code, name, category, unit, stock, minStock, purchasePrice, sellingPrice };
}

/**
 * Validasi master data jasa servis (kode Regex JSA-001, harga bulat Rupiah, estimasi menit).
 *
 * @throws ValidasiError
 */
export function validateServiceInput(raw: RawServiceInput): ValidatedServiceInput {
  const code = assertValidField("serviceCode", raw.code ?? "");
  const name = (raw.name ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) {
    throw new ValidasiError("Nama jasa minimal 2 karakter (maks. 80).", "name");
  }

  const price = parseNonNegInt(raw.price, "price", "Harga jasa");
  const estimatedMinutes = parseNonNegInt(raw.estimatedMinutes, "estimatedMinutes", "Estimasi pengerjaan (menit)", 1440);
  if (estimatedMinutes < 5) {
    throw new ValidasiError("Estimasi pengerjaan minimal 5 menit.", "estimatedMinutes");
  }

  const description = (raw.description ?? "").trim().replace(/\s+/g, " ");
  if (description.length > 300) {
    throw new ValidasiError("Deskripsi maksimal 300 karakter.", "description");
  }

  return { code, name, price, estimatedMinutes, description: description || null };
}

/**
 * Validasi perubahan stok (MASUK / RETUR wajib positif; PENYESUAIAN boleh positif atau negatif != 0)
 * dan pastikan hasil akhirnya tidak pernah negatif.
 *
 * @throws ValidasiError | StokTidakCukupError
 */
export function validateStockAdjustment(
  itemName: string,
  currentStock: number,
  mode: StockAdjustmentMode,
  rawQuantity: string | number,
  rawNote?: string | null,
): { delta: number; stockAfter: number; note: string } {
  const text = String(rawQuantity ?? "").trim();
  const isSignedInt = /^-?\d+$/.test(text);
  if (!isSignedInt) throw new ValidasiError("Jumlah perubahan stok harus berupa angka bulat.", "quantity");
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed === 0) {
    throw new ValidasiError("Jumlah perubahan stok tidak boleh 0.", "quantity");
  }
  if ((mode === "MASUK" || mode === "RETUR") && parsed < 0) {
    throw new ValidasiError("Untuk stok masuk / retur, masukkan angka positif.", "quantity");
  }
  if (Math.abs(parsed) > 100_000) {
    throw new ValidasiError("Jumlah perubahan stok terlalu besar.", "quantity");
  }

  const stockAfter = currentStock + parsed;
  if (stockAfter < 0) {
    throw new StokTidakCukupError(itemName, currentStock);
  }

  const note = (rawNote ?? "").trim().replace(/\s+/g, " ");
  if (mode === "PENYESUAIAN" && note.length < 3) {
    throw new ValidasiError("Alasan penyesuaian stok wajib diisi (min. 3 karakter).", "note");
  }
  if (note.length > 200) {
    throw new ValidasiError("Keterangan maksimal 200 karakter.", "note");
  }

  return {
    delta: parsed,
    stockAfter,
    note: note || (mode === "MASUK" ? "Penambahan stok gudang" : "Retur stok ke gudang"),
  };
}
