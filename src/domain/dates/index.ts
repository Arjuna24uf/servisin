/**
 * Utilitas tanggal untuk zona waktu bengkel (WIB, UTC+7, tanpa daylight saving).
 * Server Vercel berjalan dalam UTC, jadi "hari ini" harus dihitung manual.
 */

/** Selisih WIB terhadap UTC dalam milidetik. */
export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Awal hari (00.00 WIB) dari sebuah waktu, dalam bentuk Date UTC.
 *
 * @example startOfWibDay(new Date("2026-12-13T20:00:00Z")) // 2026-12-13T17:00:00Z (= 14 Des 00.00 WIB)
 */
export function startOfWibDay(date: Date): Date {
  const shifted = date.getTime() + WIB_OFFSET_MS;
  return new Date(shifted - (((shifted % DAY_MS) + DAY_MS) % DAY_MS) - WIB_OFFSET_MS);
}

/**
 * Geser tanggal sebanyak `days` hari (boleh negatif).
 */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/**
 * Rentang [awal, akhir) satu hari WIB yang memuat `date`. Cocok untuk query
 * `gte: start, lt: end`.
 */
export function wibDayRange(date: Date): { start: Date; end: Date } {
  const start = startOfWibDay(date);
  return { start, end: addDays(start, 1) };
}

/**
 * Kunci tanggal WIB berformat YYYYMMDD, dipakai di kode dokumen (WO/INV).
 *
 * @example toWibDateKey(new Date("2026-12-13T18:30:00Z")) // "20261214"
 */
export function toWibDateKey(date: Date): string {
  return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10).replaceAll("-", "");
}

const longDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Tanggal panjang Bahasa Indonesia, mis. "Minggu, 13 Desember 2026".
 */
export function formatLongDate(date: Date): string {
  return longDateFormatter.format(date);
}

/**
 * Jam WIB, mis. "09.30".
 */
export function formatTime(date: Date): string {
  return timeFormatter.format(date);
}

/**
 * Ubah teks "YYYY-MM-DD" (tanggal WIB) menjadi Date jam 12.00 WIB pada hari itu.
 * Mengembalikan null bila format salah atau tanggalnya tidak ada (mis. 31 Februari).
 */
export function parseWibDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day, 12) - WIB_OFFSET_MS);
  const roundTrip = toIsoDateWib(date);
  return roundTrip === value ? date : null;
}

/**
 * Tanggal WIB berformat "YYYY-MM-DD" (untuk input type="date" dan URL).
 */
export function toIsoDateWib(date: Date): string {
  return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Lama waktu yang mudah dibaca, mis. "45 mnt", "2 jam 15 mnt", "1 hari 3 jam".
 */
export function formatDuration(milliseconds: number): string {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return hours > 0 ? `${days} hari ${hours} jam` : `${days} hari`;
  if (hours > 0) return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`;
  return `${minutes} mnt`;
}

const shortWeekdayFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "short" });
const shortDateFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });

/**
 * Nama hari singkat, mis. "Min", "Sen".
 */
export function formatShortWeekday(date: Date): string {
  return shortWeekdayFormatter.format(date);
}

/**
 * Tanggal singkat, mis. "13 Des".
 */
export function formatShortDate(date: Date): string {
  return shortDateFormatter.format(date);
}

const mediumDateFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "2-digit", month: "short", year: "numeric" });

/**
 * Tanggal sedang, mis. "Selasa, 09 Des 2026" (pill tanggal di Beranda).
 */
export function formatMediumDate(date: Date): string {
  return mediumDateFormatter.format(date);
}

const dayMonthYearFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric" });

/**
 * Tanggal dengan tahun tanpa nama hari, mis. "13 Des 2026" (kolom tabel).
 */
export function formatDayMonthYear(date: Date): string {
  return dayMonthYearFormatter.format(date);
}
