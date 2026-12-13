# SERVISIN

**Aplikasi kasir dan manajemen bengkel mobil.** Mencatat kendaraan masuk, work
order, pembayaran, nota, stok sparepart, dan laporan dalam satu aplikasi web.

> Status: **Phase 0 — fondasi**. Modul aplikasi belum dibangun.

Proyek tugas Algoritma & Pemrograman II yang mencakup:

- **Bubble sort**: pengurutan data dan halaman visualisasi interaktif.
- **Try/catch**: penanganan error dengan pesan yang ramah pengguna.
- **Validasi regex**: plat nomor, nomor HP, VIN, email, password, kode barang, dan voucher.
- **Fungsi terpisah per fitur**, penamaan sesuai aturan, dan dokumentasi kode.

## Teknologi

Next.js 16 · TypeScript · Tailwind CSS 4 · Prisma 7 · PostgreSQL (Supabase) · Vercel

## Menjalankan di komputer sendiri

```bash
pnpm install
cp .env.example .env      # isi DATABASE_URL
pnpm dev                  # buka http://localhost:3000
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/SERVISIN_PRD.md](docs/SERVISIN_PRD.md) | spesifikasi produk lengkap |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | teknologi, struktur folder, keputusan |
| [docs/DATABASE.md](docs/DATABASE.md) | rancangan database & ERD |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | warna, font, komponen (Model A) |
| [docs/ASSETS.md](docs/ASSETS.md) | proses ekstraksi & daftar aset |
| [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) | ruang lingkup per phase & kriteria selesai |
