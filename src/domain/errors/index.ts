/**
 * Custom error SERVISIN (ketentuan tugas: try/catch / exception handling).
 *
 * - `AppError` dan turunannya = pelanggaran aturan bisnis yang SUDAH diduga.
 *   Pesannya aman dan ramah untuk ditampilkan ke pengguna.
 * - Error lain (mis. koneksi database putus) = tak terduga. Detailnya hanya
 *   dicatat di server; pengguna melihat pesan umum.
 */

import { formatRupiah } from "../money/format";

/** Kode error untuk dibedakan di UI / tes tanpa membandingkan teks. */
export type ErrorCode =
  | "VALIDASI"
  | "INPUT_BUKAN_ANGKA"
  | "UANG_KURANG"
  | "STOK_TIDAK_CUKUP"
  | "VOUCHER_TIDAK_BERLAKU"
  | "TRANSISI_STATUS_TIDAK_SAH"
  | "SUDAH_LUNAS"
  | "DATA_BERUBAH"
  | "LOGIN_GAGAL"
  | "AKUN_NONAKTIF"
  | "AKSES_DITOLAK"
  | "GAGAL_SIMPAN"
  | "EKSPOR_GAGAL";

/** Induk semua error aturan bisnis SERVISIN. */
export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

/** Input tidak sesuai format (regex / aturan isian). */
export class ValidasiError extends AppError {
  /** Nama kolom yang salah, mis. "plateNumber". */
  readonly field?: string;

  constructor(message: string, field?: string) {
    super("VALIDASI", message);
    this.field = field;
  }
}

/** Isian nominal berisi huruf/simbol selain angka. */
export class InputBukanAngkaError extends AppError {
  constructor() {
    super("INPUT_BUKAN_ANGKA", "Isi pakai angka saja");
  }
}

/** Uang tunai yang diterima lebih kecil dari total. */
export class UangKurangError extends AppError {
  readonly shortage: number;

  constructor(shortage: number) {
    super("UANG_KURANG", `Uang kurang ${formatRupiah(shortage)}`);
    this.shortage = shortage;
  }
}

/** Stok sparepart tidak mencukupi jumlah yang diminta. */
export class StokTidakCukupError extends AppError {
  readonly available: number;

  constructor(itemName: string, available: number) {
    super("STOK_TIDAK_CUKUP", `Stok ${itemName} tinggal ${available}`);
    this.available = available;
  }
}

/** Kode voucher salah format, tidak ada, kedaluwarsa, atau belum memenuhi syarat. */
export class VoucherTidakBerlakuError extends AppError {
  constructor() {
    super("VOUCHER_TIDAK_BERLAKU", "Voucher tidak berlaku");
  }
}

/** Perpindahan status work order yang tidak diizinkan. */
export class TransisiStatusTidakSahError extends AppError {
  constructor(from: string, to: string) {
    super("TRANSISI_STATUS_TIDAK_SAH", `Status tidak bisa diubah dari ${from} ke ${to}`);
  }
}

/** Work order / transaksi sudah dibayar sebelumnya. */
export class SudahLunasError extends AppError {
  constructor() {
    super("SUDAH_LUNAS", "Transaksi ini sudah lunas");
  }
}

/** Data diubah pengguna lain saat sedang diproses. */
export class DataBerubahError extends AppError {
  constructor() {
    super("DATA_BERUBAH", "Data berubah, periksa kembali sebelum melanjutkan");
  }
}

/** Email atau password salah. Pesan sengaja umum agar tidak membocorkan akun mana yang ada. */
export class LoginGagalError extends AppError {
  constructor() {
    super("LOGIN_GAGAL", "Email atau password salah");
  }
}

/** Akun karyawan dinonaktifkan admin. */
export class AkunNonaktifError extends AppError {
  constructor() {
    super("AKUN_NONAKTIF", "Akun tidak aktif. Hubungi admin bengkel.");
  }
}

/** Role pengguna tidak berhak menjalankan aksi ini. */
export class AksesDitolakError extends AppError {
  constructor() {
    super("AKSES_DITOLAK", "Kamu tidak punya akses ke fitur ini");
  }
}

/** Penyimpanan ke database gagal (mis. koneksi putus). */
export class GagalSimpanError extends AppError {
  constructor() {
    super("GAGAL_SIMPAN", "Gagal menyimpan, coba lagi");
  }
}

/** Pembuatan file ekspor gagal. */
export class EksporGagalError extends AppError {
  constructor() {
    super("EKSPOR_GAGAL", "Ekspor gagal, coba lagi.");
  }
}

/** Pesan umum untuk error yang tidak terduga. */
export const PESAN_ERROR_UMUM = "Terjadi kesalahan. Coba lagi beberapa saat lagi.";

/**
 * Ubah error apa pun menjadi pesan yang aman ditampilkan ke pengguna.
 * Error tak terduga tidak pernah menampilkan detail teknis / stack trace.
 */
export function toUserMessage(error: unknown): string {
  return error instanceof AppError ? error.message : PESAN_ERROR_UMUM;
}
