@AGENTS.md

# SERVISIN — aturan kerja untuk Claude Code

Aplikasi kasir & manajemen bengkel mobil (tugas Algoritma & Pemrograman II +
portofolio). Spesifikasi utama: `docs/SERVISIN_PRD.md`. Penyesuaian terhadap PRD:
`docs/ARCHITECTURE.md` bagian "Catatan keputusan".

## Aturan utama

- Baca PRD dan dokumen di `docs/` sebelum mengubah kode.
- Kerjakan per phase (`docs/ACCEPTANCE.md`). Jangan membangun seluruh aplikasi sekaligus.
- Jangan mengganti teknologi yang sudah berjalan tanpa alasan teknis yang dicatat.
- Jangan menghapus file atau fitur yang sudah ada tanpa persetujuan pemilik.
- Jangan mengarang hasil tes. Jangan menyebut fitur selesai sebelum dites.
- Laporkan dalam Bahasa Indonesia santai, dan jelaskan istilah teknis untuk
  pemilik yang masih semester awal.

## Ketentuan tugas yang wajib terlihat di kode

1. **Bubble sort** manual di `src/domain/sorting/` — jangan pakai `Array.prototype.sort()` untuk daftar yang wajib diurutkan.
2. **Try/catch** dengan custom error di `src/domain/errors/`.
3. **Validasi regex** terpusat di `src/domain/validation/`, dipakai di form **dan** server.
4. **Satu fungsi per tugas**, camelCase (fungsi/variabel), PascalCase (komponen/tipe/kelas error), **JSDoc** di setiap fungsi publik.

## Konvensi teknis

- Next.js 16 App Router: baca `node_modules/next/dist/docs/` sebelum memakai API Next.
- Uang selalu `number` bulat Rupiah (tanpa float), format tampilan `Rp1.250.000`.
- Cek role di server: halaman pakai `requireRole`, server action pakai `authorizeAction` (`src/server/auth/dal.ts`). Menyembunyikan menu saja tidak cukup.
- Login buatan sendiri (keputusan K12), bukan Supabase Auth. Supabase hanya database.
- Pembayaran & perubahan stok dalam satu `prisma.$transaction`.
- Warna & font hanya dari token di `src/app/globals.css` (lihat `docs/DESIGN_SYSTEM.md`).
  Teks putih di atas oranye memakai `orange-strong`, bukan `orange`.
- Ikon: Lucide. Ilustrasi: hanya dari `public/assets` yang statusnya `disetujui`
  di `asset-manifest.json`; tampilkan dengan `object-fit: contain`.
- Jangan pakai emoji sebagai ikon.

## Aset

Jangan mengedit `public/assets` manual. Ubah `tools/assets/asset-map.json`, lalu
jalankan `tools/assets/extract_assets.py` (lihat `docs/ASSETS.md`).

## Perintah

```bash
pnpm dev               # server development
pnpm build             # build produksi
pnpm lint              # ESLint
pnpm typecheck         # cek tipe TypeScript
pnpm test              # unit test (Vitest)
pnpm test:e2e          # tes browser (Playwright), butuh `pnpm build` + data demo
pnpm db:migrate        # terapkan migrasi Prisma
pnpm db:seed           # isi ulang data demo (ditolak bila ada data asli)
npx prisma validate    # cek skema database
```
