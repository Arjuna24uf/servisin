/**
 * Validasi regex SERVISIN (ketentuan tugas: validasi regex).
 *
 * Satu sumber aturan untuk form (umpan balik langsung) DAN server (keamanan),
 * sesuai PRD Part 5. Penyesuaian terhadap PRD dicatat di docs/ARCHITECTURE.md.
 */

import { ValidasiError } from "../errors";

/** Pola regex semua isian penting. */
export const PATTERNS = {
  /** Plat Indonesia: 1–2 huruf, 1–4 angka, 1–3 huruf. Spasi opsional. Contoh: B 1234 KJT */
  plateNumber: /^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,3}$/,
  /** HP Indonesia: 08… atau 628…, total 10–14 digit. (PRD: ^(?:08|62)\d{8,11}$, lihat K5) */
  phone: /^(?:08|628)\d{7,11}$/,
  /** Email standar sederhana: nama@domain.tld */
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  /** Password: min. 8 karakter, ada huruf kecil, huruf besar, dan angka. */
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
  /** Nomor rangka (VIN): 17 karakter, tanpa huruf I, O, Q. */
  vin: /^[A-HJ-NPR-Z0-9]{17}$/,
  /** Kode sparepart: SPR-001 */
  sparepartCode: /^SPR-\d{3}$/,
  /** Kode jasa: JSA-001 */
  serviceCode: /^JSA-\d{3}$/,
  /** Kode work order: WO-YYYYMMDD-001 */
  workOrderCode: /^WO-\d{8}-\d{3}$/,
  /** Kode voucher: huruf kapital & angka, 4–12 karakter */
  voucherCode: /^[A-Z0-9]{4,12}$/,
  /** Nama orang: huruf (termasuk beraksen), spasi, titik, apostrof, tanda hubung; 2–60 karakter */
  personName: /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/,
  /** Tanggal di URL, mis. ?tanggal=2026-12-13 */
  isoDate: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/,
} as const;

/** Nama isian yang bisa divalidasi. */
export type FieldName = keyof typeof PATTERNS;

/** Pesan error per isian (dipakai di bawah input). */
export const MESSAGES: Record<FieldName, string> = {
  plateNumber: "Format plat salah. Contoh: B 1234 ABC",
  phone: "No HP harus diawali 08 / 62, 10–13 digit",
  email: "Format email tidak valid",
  password: "Minimal 8 karakter, ada huruf besar, huruf kecil, dan angka",
  vin: "VIN harus 17 karakter, tanpa huruf I, O, Q",
  sparepartCode: "Format kode: SPR-001",
  serviceCode: "Format kode: JSA-001",
  workOrderCode: "Format kode: WO-20261213-001",
  voucherCode: "Huruf kapital dan angka, 4–12 karakter",
  personName: "Nama hanya boleh huruf",
  isoDate: "Format tanggal harus TTTT-BB-HH, contoh 2026-12-13",
};

/** Hasil validasi satu isian. */
export type ValidationResult = { valid: true; value: string } | { valid: false; message: string };

/**
 * Rapikan input sebelum dicek: buang spasi berlebih dan, untuk isian
 * berbasis kode, ubah ke huruf kapital.
 */
export function normalizeInput(field: FieldName, raw: string): string {
  // Password dipakai persis seperti diketik (spasi pun bagian dari password).
  if (field === "password") return raw;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  switch (field) {
    case "plateNumber":
    case "vin":
    case "sparepartCode":
    case "serviceCode":
    case "workOrderCode":
    case "voucherCode":
      return trimmed.toUpperCase();
    case "phone":
      return trimmed.replace(/[\s-]/g, "").replace(/^\+/, "");
    case "email":
      return trimmed.toLowerCase();
    default:
      return trimmed;
  }
}

/**
 * Cek satu isian terhadap pola regex-nya.
 *
 * @example
 * validateField("plateNumber", "b 1234 kjt") // { valid: true, value: "B 1234 KJT" }
 */
export function validateField(field: FieldName, raw: string): ValidationResult {
  const value = normalizeInput(field, raw);
  return PATTERNS[field].test(value) ? { valid: true, value } : { valid: false, message: MESSAGES[field] };
}

/**
 * Sama seperti `validateField`, tetapi melempar error bila tidak valid.
 * Dipakai di server action.
 *
 * @throws ValidasiError
 */
export function assertValidField(field: FieldName, raw: string): string {
  const result = validateField(field, raw);
  if (!result.valid) throw new ValidasiError(result.message, field);
  return result.value;
}

/**
 * Bentuk plat untuk tampilan: "b1234kjt" → "B 1234 KJT".
 * Mengembalikan null bila bukan plat yang sah.
 */
export function formatPlateNumber(raw: string): string | null {
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  const match = /^([A-Z]{1,2})(\d{1,4})([A-Z]{1,3})$/.exec(compact);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : null;
}

/**
 * Kunci plat untuk pencarian & keunikan di database: "B 1234 KJT" → "B1234KJT".
 */
export function toPlateKey(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, "");
}

/**
 * No HP untuk tampilan, dikelompokkan 4 digit: "081234567890" → "0812-3456-7890".
 * Nilai yang bukan angka dikembalikan apa adanya.
 */
export function formatPhoneNumber(raw: string): string {
  if (!/^\d+$/.test(raw)) return raw;
  return raw.match(/.{1,4}/g)!.join("-");
}
