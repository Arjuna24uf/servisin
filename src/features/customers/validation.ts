/**
 * Validasi isian form & server untuk modul Pelanggan & Kendaraan (Phase 2b).
 * Memakai aturan regex terpusat di `src/domain/validation/` agar umpan balik
 * form dan penjagaan server 100% identik.
 */

import { ValidasiError } from "@/domain/errors";
import { assertValidField, formatPlateNumber, toPlateKey } from "@/domain/validation";

/** Hasil validasi data pelanggan siap simpan ke database. */
export type ValidatedCustomerInput = {
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
};

/** Hasil validasi data kendaraan siap simpan ke database. */
export type ValidatedVehicleInput = {
  plateNumber: string;
  plateKey: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  vin: string | null;
  lastOdometer: number;
};

/** Input mentah pelanggan dari form / server action. */
export type RawCustomerInput = {
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
};

/** Input mentah kendaraan dari form / server action. */
export type RawVehicleInput = {
  plateNumber: string;
  brand: string;
  model: string;
  year: string | number;
  color?: string | null;
  vin?: string | null;
  lastOdometer: string | number;
};

/** Interval standar pengingat servis berkala (km & bulan). */
export const SERVICE_INTERVAL_KM = 10_000;
export const SERVICE_INTERVAL_MONTHS = 3;

const MIN_VEHICLE_YEAR = 1950;
const MAX_ODOMETER_KM = 2_000_000;

/**
 * Validasi dan normalkan data pelanggan (nama, HP wajib; email & alamat opsional).
 *
 * @throws ValidasiError bila format salah.
 */
export function validateCustomerInput(raw: RawCustomerInput): ValidatedCustomerInput {
  const name = assertValidField("personName", raw.name ?? "");
  const phone = assertValidField("phone", raw.phone ?? "");

  const rawEmail = (raw.email ?? "").trim();
  const email = rawEmail ? assertValidField("email", rawEmail) : null;

  const rawAddress = (raw.address ?? "").trim().replace(/\s+/g, " ");
  if (rawAddress.length > 200) {
    throw new ValidasiError("Alamat maksimal 200 karakter", "address");
  }

  return { name, phone, email, address: rawAddress || null };
}

/**
 * Validasi bilangan bulat dari input form/server.
 *
 * @throws ValidasiError bila kosong, bukan angka bulat, atau di luar rentang.
 */
function parseIntegerField(raw: string | number, field: string, min: number, max: number, label: string): number {
  const text = String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) {
    throw new ValidasiError(`${label} harus berupa angka bulat`, field);
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new ValidasiError(`${label} harus antara ${min} sampai ${max}`, field);
  }
  return value;
}

/**
 * Validasi dan normalkan data kendaraan (plat, merek, model, tahun, KM wajib;
 * warna & VIN 17 karakter opsional).
 *
 * @throws ValidasiError bila ada isian tidak valid.
 */
export function validateVehicleInput(raw: RawVehicleInput, currentYear = new Date().getFullYear()): ValidatedVehicleInput {
  const normalizedPlate = assertValidField("plateNumber", raw.plateNumber ?? "");
  const plateNumber = formatPlateNumber(normalizedPlate) ?? normalizedPlate;
  const plateKey = toPlateKey(plateNumber);

  const brand = (raw.brand ?? "").trim().replace(/\s+/g, " ");
  if (brand.length < 2 || brand.length > 40) {
    throw new ValidasiError("Merek kendaraan minimal 2 karakter", "brand");
  }

  const model = (raw.model ?? "").trim().replace(/\s+/g, " ");
  if (model.length < 1 || model.length > 50) {
    throw new ValidasiError("Model kendaraan wajib diisi", "model");
  }

  const year = parseIntegerField(raw.year, "year", MIN_VEHICLE_YEAR, currentYear + 1, "Tahun kendaraan");

  const rawColor = (raw.color ?? "").trim().replace(/\s+/g, " ");
  if (rawColor.length > 30) {
    throw new ValidasiError("Warna maksimal 30 karakter", "color");
  }

  const rawVin = (raw.vin ?? "").trim();
  const vin = rawVin ? assertValidField("vin", rawVin) : null;

  const lastOdometer = parseIntegerField(raw.lastOdometer, "lastOdometer", 0, MAX_ODOMETER_KM, "KM terakhir");

  return {
    plateNumber,
    plateKey,
    brand,
    model,
    year,
    color: rawColor || null,
    vin,
    lastOdometer,
  };
}

/**
 * Hitung estimasi pengingat servis berikutnya (+10.000 km atau +3 bulan dari servis terakhir).
 */
export function computeNextServiceEstimate(
  lastOdometer: number,
  lastServiceAt: Date | null,
): { nextOdometer: number; nextDate: Date | null } {
  const nextOdometer = lastOdometer + SERVICE_INTERVAL_KM;
  if (!lastServiceAt) return { nextOdometer, nextDate: null };
  const nextDate = new Date(lastServiceAt.getTime());
  nextDate.setMonth(nextDate.getMonth() + SERVICE_INTERVAL_MONTHS);
  return { nextOdometer, nextDate };
}
