/**
 * Validasi profil bengkel modul Pengaturan (Phase 6 — khusus Admin).
 */

import { ValidasiError } from "@/domain/errors";
import { assertWholeRupiah, parseRupiahInput } from "@/domain/money";
import { assertValidField } from "@/domain/validation";

export type WorkshopSettingInput = {
  name: string;
  address: string;
  phone: string;
  dailyRevenueTarget: string | number;
};

export type ValidatedWorkshopSetting = {
  name: string;
  address: string;
  phone: string;
  dailyRevenueTarget: number;
};

/**
 * Validasi form profil bengkel (nama, alamat, nomor HP Regex, target omzet harian).
 *
 * @throws ValidasiError / InputBukanAngkaError
 */
export function validateWorkshopSetting(input: WorkshopSettingInput): ValidatedWorkshopSetting {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 80) {
    throw new ValidasiError("Nama bengkel harus 3–80 karakter.", "name");
  }

  const address = input.address.trim().replace(/\s+/g, " ");
  if (address.length < 5 || address.length > 200) {
    throw new ValidasiError("Alamat bengkel harus 5–200 karakter.", "address");
  }

  const phone = assertValidField("phone", input.phone);

  const rawTarget = String(input.dailyRevenueTarget ?? "").trim();
  const target = rawTarget === "" ? 0 : parseRupiahInput(rawTarget);
  assertWholeRupiah(target, "Target omzet harian");
  if (target > 1_000_000_000) {
    throw new ValidasiError("Target omzet harian terlalu besar.", "dailyRevenueTarget");
  }

  return { name, address, phone, dailyRevenueTarget: target };
}
