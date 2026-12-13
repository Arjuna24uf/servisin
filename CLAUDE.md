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

## Aturan UI/UX (dari pemilik)

Kerjakan UI sebagai Senior Product Designer sekaligus Senior Frontend Engineer,
bukan sekadar menulis JSX dan CSS.

**Desain dulu**, sebelum mengubah halaman:
1. Periksa tampilan yang sudah ada.
2. Cocokkan dengan referensi Model A (`design/reference/ui-reference-model-a.webp`).
3. Tentukan hierarki informasi.
4. Tentukan layout untuk tiap ukuran layar dan rencanakan perilaku responsifnya sebelum menulis CSS.
5. Pakai ulang token dan komponen yang sudah ada.

**Responsif:** jangan cuma mengecilkan layout desktop. Rancang khusus untuk
1440, 1024, 768, 430, 390, dan 360 px. Cegah:
- scroll ke samping
- komponen bertumpuk
- teks terpotong
- tabel tidak bisa dipakai
- tinggi kartu tidak konsisten
- navigasi menutupi aksi penting
- gambar gepeng atau terpotong

**Tampilan Model A dipertahankan:**
- navigasi teal gelap
- permukaan putih dan abu lembut
- CTA oranye seperlunya
- interaksi warna teal
- jarak konsisten
- kesan otomotif profesional

Tanpa dekorasi yang tidak perlu. Utamakan hierarki, keterbacaan, dan efisiensi kerja.

**Disiplin:**
- Satu modul per waktu.
- Jangan mengubah keputusan desain yang sudah disetujui tanpa menjelaskan alasannya dan mendapat persetujuan.
- Jangan menambah fitur yang tidak diminta.
- Jangan menyentuh modul lain.
- Jangan mengganti komponen tanpa alasan.

**Verifikasi visual** setelah implementasi:
1. Jalankan aplikasi dan buka di browser sungguhan (Playwright).
2. Ambil screenshot desktop dan HP, lalu periksa hasilnya.
3. Bandingkan dengan referensi.
4. Catat cacat, perbaiki, ulangi.

Build sukses ≠ UI selesai.

**Gambar:**
- Pakai aset yang disetujui dan pertahankan rasio aslinya.
- Gambar kendaraan dan sparepart memakai `object-fit: contain`.
- Jangan memotong bagian penting dan jangan meregangkan gambar.
- Periksa pinggiran PNG transparan.
- Pakai ukuran gambar yang sesuai.

**Modul baru dianggap selesai** bila:
- fungsi utamanya jalan
- layoutnya responsif
- tampilannya di browser sudah diperiksa
- interaksinya sudah dites
- cacat visualnya sudah diperbaiki
- fitur lain tidak rusak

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
