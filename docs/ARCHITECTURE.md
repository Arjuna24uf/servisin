# Arsitektur SERVISIN

Dokumen ini menjelaskan teknologi, struktur folder, pembagian lapisan kode, dan
keputusan yang menyesuaikan `docs/SERVISIN_PRD.md`.

## 1. Teknologi

| Bagian | Pilihan | Versi |
|---|---|---|
| Framework (frontend + backend) | Next.js App Router | 16.5 |
| Bahasa | TypeScript | 5 |
| UI | React, Tailwind CSS, ikon Lucide, grafik Recharts | React 19.3, Tailwind 4.3 |
| Database | PostgreSQL (Supabase untuk online, Postgres lokal untuk development) | 16 |
| Akses database | Prisma ORM + driver adapter `@prisma/adapter-pg` | 7.10.1 (stabil) |
| Login | Buatan sendiri: password di-hash bcrypt, sesi = cookie httpOnly berisi JWT bertanda tangan (`jose`), role dicek di server (lihat K12) | — |
| Tes | Vitest (unit), Playwright (browser) | dipasang di Phase 1 |
| Deploy | Vercel (dari GitHub `Arjuna24uf/servisin`) | — |

## 2. Struktur folder (target)

```text
servisin/
├── docs/                  PRD, arsitektur, database, desain, aset, acceptance
├── design/
│   ├── reference/         gambar referensi asli dari pemilik proyek
│   └── asset-preview/     contact sheet hasil ekstraksi (untuk persetujuan)
├── prisma/
│   └── schema.prisma      skema database
├── public/assets/         aset hasil ekstraksi + asset-manifest.json
├── tools/assets/          skrip deteksi & ekstraksi aset (Python)
└── src/
    ├── app/               halaman & route (lapisan presentasi)
    │   ├── (auth)/login
    │   └── (app)/...      beranda, pelanggan, work-order, kasir, gudang, laporan, lab-bubble-sort, pengaturan
    ├── components/        komponen UI yang dipakai ulang (Button, Input, Badge, Toast, Modal, PlatNomor, ...)
    ├── features/          use case per modul (server actions), mis. features/kasir/prosesPembayaran.ts
    ├── domain/            aturan bisnis murni, tanpa React & tanpa database
    │   ├── sorting/       bubbleSort + versi langkah-demi-langkah
    │   ├── validation/    semua regex & fungsi validasi
    │   ├── errors/        custom error (StokTidakCukupError, UangKurangError, ...)
    │   └── money/         hitung subtotal, diskon, kembalian (Int Rupiah)
    ├── server/            akses database (Prisma), auth, cek role
    └── generated/prisma/  Prisma Client hasil generate (tidak di-commit)
```

## 3. Lapisan kode (PRD 8.3)

1. **Presentasi** (`src/app`, `src/components`): hanya menampilkan data dan
   meneruskan aksi. Tidak menghitung uang atau stok sendiri.
2. **Use case** (`src/features`): server action yang mengatur alur, misalnya
   proses pembayaran: validasi → cek stok → transaksi database → hasil.
3. **Domain** (`src/domain`): fungsi murni yang mudah dites, termasuk
   `bubbleSort`, regex validasi, perhitungan uang, dan custom error.
4. **Persistensi** (`src/server`): Prisma, transaksi database, dan cek role.
5. **Integrasi luar**: tautan WhatsApp (`wa.me`), pembuatan PDF, dan ekspor CSV.

## 4. Pola penting

- **Validasi dua kali**: regex yang sama (`src/domain/validation`) dipakai di form
  (umpan balik langsung) dan di server action (keamanan).
- **Role di server**: setiap server action memanggil `requireRole(...)` sebelum
  menyentuh database. Menu yang disembunyikan hanya pelengkap.
- **Pembayaran atomic**: satu `prisma.$transaction` untuk membuat transaksi,
  pembayaran, mengurangi stok (`UPDATE ... WHERE stock >= qty`), mencatat
  pergerakan stok, dan menandai WO `LUNAS`. Bila satu langkah gagal, semuanya batal.
- **Cegah bayar dobel**: `Transaction.workOrderId` dan `Payment.transactionId`
  bersifat unik di database.
- **Try/catch**: custom error untuk aturan bisnis (pesan ramah untuk pengguna),
  error tak terduga dicatat di server tanpa stack trace ke pengguna.
- **Bubble sort**: semua daftar yang wajib bisa diurutkan memakai
  `src/domain/sorting/bubbleSort.ts`, bukan `Array.prototype.sort()`.

## 5. Catatan keputusan (penyesuaian terhadap PRD)

| # | PRD | Keputusan | Alasan |
|---|---|---|---|
| K1 | React + Vite + Express (8.2, "such as") | **Next.js** (frontend + backend dalam satu project) | Deploy ke Vercel yang sudah dipilih pemilik; Express butuh hosting terpisah di Vercel. Tetap memenuhi validasi server, cek role server, dan transaksi atomic. |
| K2 | Prisma | Prisma **7.10.1** | Tag `latest` di npm menunjuk 8.0.0-rc (belum stabil). |
| K3 | Font Satoshi / Plus Jakarta Sans + Inter | **Plus Jakarta Sans** (judul), **Inter** (teks), **JetBrains Mono** (plat, kode, nominal nota) | Satoshi tidak tersedia di Google Fonts; mono membuat angka sejajar. |
| K4 | Orange #F28C28 untuk CTA | Tetap dipakai sebagai aksen; tombol bertulisan putih memakai `orange-strong` #AA4F09 | Putih di atas #F28C28 hanya 2,45:1, gagal WCAG AA (4,5:1). Detail di `DESIGN_SYSTEM.md`. |
| K5 | Regex HP `^(?:08\|62)\d{8,11}$` | `^(?:08\|628)\d{7,11}$` | Regex PRD meloloskan `62123…` yang bukan nomor HP. |
| K6 | Contoh bubble sort tanpa berhenti dini | Ditambah `break` bila satu putaran tanpa tukar | Lebih efisien; penghitung tetap akurat. |
| K7 | Entitas `Roles` | Enum `Role` (ADMIN, KASIR) | Hanya dua role tetap; enum lebih sederhana dan aman. |
| K8 | Logo asli saja | Ditambah varian **putih** (sidebar teal) & **hitam** (printer thermal) | Tulisan logo asli tidak terbaca di latar gelap. Bentuk logo tidak diubah. |
| K9 | Semua fitur PRD | Dibagi **Versi Tugas** (deadline minggu ini) dan **Versi Lanjutan** | Lihat `docs/ACCEPTANCE.md`. |
| K10 | Sapaan dengan emoji di kolase UI | Tanpa emoji | PRD 14.10 melarang emoji sebagai ikon. |
| K11 | Scaffold Next 16 menyalakan `cacheComponents` | Dimatikan | Dengan fitur itu, setiap pembacaan cookie/database wajib dibungkus `<Suspense>` atau build gagal. Hampir semua halaman SERVISIN membaca sesi & data per pengguna, jadi fitur ini menambah kerumitan tanpa manfaat berarti untuk tugas ini. Bisa dinyalakan lagi nanti. |
| K12 | Rencana awal: Supabase Auth | Login buatan sendiri (bcrypt + cookie JWT `jose`); Supabase hanya dipakai sebagai database PostgreSQL | (1) Container pengembangan tidak bisa menghubungi supabase.com, jadi Supabase Auth tidak bisa dites di sini; (2) PRD 4.1 meminta validasi regex password & pesan login umum yang lebih mudah dikontrol sendiri; (3) alurnya lebih mudah dijelaskan saat presentasi. Keamanan: hash bcrypt cost 12, cookie httpOnly + SameSite=Lax + Secure di produksi, role & status aktif dibaca dari database di setiap permintaan, proxy menolak cookie palsu. |
| K13 | PRD: menu samping (drawer) di HP | Navigasi bawah di HP (< 768px): Beranda, Pelanggan, Work Order, Kasir, Lainnya. "Lainnya" berisi Gudang, Laporan, Lab Bubble Sort, Pengaturan (sesuai role) | Revisi UI Beranda Desember 2026: menu utama terjangkau jempol, tidak perlu membuka drawer. Breakpoint: HP < 768px, tablet 768–1279px (sidebar ikon), desktop ≥ 1280px (sidebar penuh). Hak akses tetap dicek di server. |
| K14 | Angka Beranda awal | Definisi tunggal di `src/features/dashboard/metrics.ts`: "Mobil di bengkel" = kendaraan berbeda dengan WO belum lunas; "WO aktif" = Antre + Tunggu ACC + Dikerjakan; "WO siap dibayar" = Selesai belum bayar; "Selesai hari ini" = WO yang berubah ke Selesai pada tanggal itu; "Lunas" = WO dibayar pada tanggal itu | Sebelumnya "Mobil di bengkel" menghitung WO (satu mobil dengan dua WO terhitung dua) dan arti "Selesai" berbeda di dua kartu. |
| K15 | Daftar pelanggan/kendaraan | Disaring di database (Prisma), lalu diurutkan dengan **bubble sort** di server aplikasi, baru dipotong per halaman (10 baris). Parameter daftar dibaca dari URL (`?tab=&cari=&urut=&arah=&hal=`) dan nilai tak dikenal diganti bawaan | Ketentuan tugas: urutan tabel pelanggan memakai bubble sort. Data bengkel kecil (ratusan baris) sehingga mengurutkan di aplikasi masih ringan. URL menyimpan keadaan daftar, jadi bisa dibagikan/di-refresh dan jalan tanpa JavaScript. "Servis terakhir" = WO terakhir yang tidak dibatalkan. |
