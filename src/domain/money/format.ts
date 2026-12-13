/**
 * Format tampilan Rupiah. Dipisah dari perhitungan agar modul error bisa
 * memakainya tanpa ketergantungan melingkar.
 */

const rupiahFormatter = new Intl.NumberFormat("id-ID");

/**
 * Format angka menjadi Rupiah, mis. 1250000 → "Rp1.250.000".
 */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}Rp${rupiahFormatter.format(Math.abs(Math.trunc(amount)))}`;
}
