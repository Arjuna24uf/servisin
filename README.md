# SERVISIN

**Aplikasi kasir (POS) dan manajemen bengkel mobil modern.** Mencatat kendaraan masuk, work order (Kanban & ACC pelanggan), transaksi pembayaran & nota thermal 80mm, gudang sparepart/jasa non-negatif, laporan keuangan, serta laboratorium simulasi **Bubble Sort** interaktif dalam satu aplikasi web responsif (Desktop, Tablet, dan HP).

> Status: **Selesai (Phase 0 – Phase 6 + QA & Upgrade UI Model A)**. Seluruh modul teruji (139 unit test Vitest + 29 E2E Playwright).
>
> **Demo Online (Vercel + Neon Postgres):** https://servisin-lyart.vercel.app

---

## Pemenuhan 4 Konsep Utama Tugas Algoritma & Pemrograman II

| Konsep Wajib | Implementasi di SERVISIN | Lokasi Kode |
|---|---|---|
| **1. Bubble Sort manual** (tanpa `Array.prototype.sort()`) | Dipakai pada Sparepart Terlaris Beranda, pengurutan tabel/kartu Pelanggan & Kendaraan, Gudang Sparepart & Jasa, Peringkat Terlaris Laporan, serta simulasi animasi langkah demi langkah di **Lab Bubble Sort** | [src/domain/sorting/bubbleSort.ts](src/domain/sorting/bubbleSort.ts) |
| **2. Try/Catch & Exception Handling** | Hirarki custom error ramah pengguna (`AppError`, `ValidasiError`, `InputBukanAngkaError`, `UangKurangError`, `StokTidakCukupError`, `VoucherTidakBerlakuError`, `SudahLunasError`, `TransisiStatusTidakSahError`, `AksesDitolakError`, `GagalSimpanError`, `EksporGagalError`) | [src/domain/errors/index.ts](src/domain/errors/index.ts) |
| **3. Validasi Regex** (Form + Server) | Aturan Regex terpusat untuk plat nomor Indonesia, No. HP, email, password kuat, VIN 17 karakter, kode `SPR-NNN` / `JSA-NNN` / `WO-YYYYMMDD-NNN`, kode voucher, nama orang, dan tanggal ISO | [src/domain/validation/index.ts](src/domain/validation/index.ts) |
| **4. Fungsi terpisah, penamaan & dokumentasi** | Struktur modular per domain (`src/domain/`) & per fitur (`src/features/`), penamaan `camelCase`/`PascalCase` konsisten, dan komentar JSDoc pada fungsi publik | `src/domain/`, `src/features/`, `docs/` |

---

## Fitur Utama

- **Autentikasi & RBAC Server-Side (`ADMIN` vs `KASIR`)**: Sesi JWT bertanda tangan, hash bcrypt, validasi status aktif akun di database, dan proteksi rute/aksi langsung di server.
- **Beranda (Dashboard Model A)**: KPI Omzet + grafik sparkline 7 hari + progres target harian, ringkasan 5 status WO, Sparepart Terlaris (Bubble Sort), Stok Menipis, Servis Berjalan, serta pintasan cepat **Command Palette (`Ctrl + K`)**.
- **Pelanggan & Kendaraan**: Daftar pelanggan & kendaraan dengan pencarian plat/HP, pengurutan Bubble Sort, tambah pelanggan & **Mobil Masuk** atomik, serta halaman **Detail Kendaraan** + riwayat servis & pengingat servis berikutnya.
- **Work Order (WO)**: Papan Kanban (`Antre`, `Tunggu ACC`, `Dikerjakan`, `Selesai`, `Lunas`) dengan tombol aksi cepat 1-klik, modal **Buat WO**, dan halaman **Detail Work Order** (ACC pelanggan, tambah/hapus item jasa & sparepart dengan cek stok, riwayat status).
- **Kasir / Transaksi & Nota 80mm**: Pembayaran dari Work Order maupun penjualan sparepart langsung dalam 1 transaksi atomik (`prisma.$transaction`), validasi voucher Regex (`HEMAT10`), metode `Tunai / Transfer / QRIS`, kalkulasi kembalian & guard `UangKurangError` / `SudahLunasError`, nota thermal **80mm** siap cetak/PDF, salin teks nota, dan tautan **Kirim ke WhatsApp**.
- **Gudang (Sparepart & Jasa)**: Master data sparepart & jasa, filter Stok Menipis, mutasi stok dengan proteksi stok non-negatif (`StokTidakCukupError`), serta riwayat mutasi stok (harga modal & mutasi khusus Admin).
- **Laporan (Khusus Admin)**: Filter rentang tanggal (14 hari, 30 hari, 7 hari, 90 hari, kustom), 4 KPI terukur (`Omzet = Σ transaksi lunas`), Grafik Omzet interaktif, Peringkat Terlaris (`Sparepart` & `Jasa` via Bubble Sort), dan **Ekspor CSV** (`/api/laporan/csv`).
- **Lab Bubble Sort**: Simulator interaktif memakai data bengkel nyata dengan kontrol dataset, arah urut, kecepatan animasi, penghitung *Putaran / Perbandingan / Penukaran*, kotak penjelasan *Langkah Saat Ini*, dan panel kode sumber.
- **Pengaturan Bengkel (Khusus Admin)**: Profil bengkel untuk kop nota, target omzet harian, dan daftar akun karyawan.

---

## Teknologi

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 · PostgreSQL · Vitest · Playwright

---

## Menjalankan di Komputer Sendiri

Butuh Node.js 20+, pnpm, dan PostgreSQL (atau `prisma dev` bawaan Prisma 7).

```bash
pnpm install
cp .env.example .env      # isi DATABASE_URL dan SESSION_SECRET
pnpm db:migrate           # buat tabel
pnpm db:seed              # isi data demo
pnpm dev                  # buka http://localhost:3000
```

### Akun Demo (Seed Lokal)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@servisin.test` | `Servisin123` |
| Kasir | `kasir@servisin.test` | `Kasir12345` |
| Kasir nonaktif (untuk uji) | `nonaktif@servisin.test` | `Kasir12345` |

Voucher demo aktif: **`HEMAT10`** (diskon 10%, maks. Rp200.000, minimal transaksi Rp500.000).

> Untuk database online/produksi, password akun demo **wajib** diatur sendiri lewat `SEED_ADMIN_PASSWORD` dan `SEED_KASIR_PASSWORD`.

---

## Pengujian

```bash
pnpm typecheck                  # cek TypeScript (0 error)
pnpm lint                       # cek ESLint (0 error, 0 warning)
pnpm test                       # 19 file, 139 unit test Vitest
pnpm build && pnpm test:e2e     # build produksi + 29 tes E2E Playwright (8 viewport)
```

Screenshot hasil pengujian desktop, tablet, dan mobile tersimpan di `design/screenshots/`.

---

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/SERVISIN_PRD.md](docs/SERVISIN_PRD.md) | Spesifikasi produk lengkap |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Teknologi, struktur folder, keputusan arsitektur |
| [docs/DATABASE.md](docs/DATABASE.md) | Rancangan database & ERD |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Token warna, font, komponen (Model A) |
| [docs/ASSETS.md](docs/ASSETS.md) | Proses ekstraksi & daftar aset |
| [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) | Ruang lingkup per phase & kriteria selesai |
