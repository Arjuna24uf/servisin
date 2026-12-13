# Ruang Lingkup & Acceptance Criteria

## 1. Ketentuan tugas Algoritma & Pemrograman II

| Ketentuan | Di mana di SERVISIN | Bukti yang bisa ditunjukkan |
|---|---|---|
| Implementasi **bubble sort** | `src/domain/sorting/bubbleSort.ts`; dipakai di sparepart terlaris, tabel pelanggan & gudang, peringkat laporan; halaman **Lab Bubble Sort** | unit test + animasi langkah demi langkah |
| **Try/catch (exception)** | custom error di `src/domain/errors`; dipakai di pembayaran, stok, voucher, simpan data, ekspor CSV | pesan "Uang kurang Rp…", "Stok … tinggal 2", "Ekspor gagal" |
| **Validasi regex** | `src/domain/validation`; plat, HP, email, password, VIN, kode SPR/JSA/WO, voucher, nama | input 3 kondisi (normal, valid, error) + unit test |
| **Fungsi terpisah per fitur, penamaan sesuai aturan, dokumentasi** | struktur `features/` & `domain/`; camelCase untuk fungsi/variabel, PascalCase untuk komponen/tipe; JSDoc di setiap fungsi publik | README + `docs/` |

## 2. Versi Tugas (target deadline)

| Phase | Isi | Selesai bila |
|---|---|---|
| 0 | Audit, fondasi, token desain, aset, rancangan DB | dokumen & contact sheet diperiksa pemilik |
| 1 | Login + role, layout (sidebar, header, mobile), komponen dasar, dashboard (data demo berlabel), **modul domain: bubbleSort, regex, custom error, money** + unit test | login admin/kasir berhasil; kasir tidak bisa buka halaman admin (dicek di server); semua unit test lulus |
| 2 | Pelanggan & kendaraan: CRUD, cari plat, riwayat servis | plat/VIN salah ditolak di form **dan** server |
| 3 | Work order: buat, estimasi, ACC, mekanik, kanban, riwayat status | transisi status tidak sah ditolak; stok kurang ditolak tanpa data setengah jadi |
| 4 | Gudang: sparepart, jasa, tambah stok, riwayat stok, stok menipis | stok tidak pernah negatif |
| 5 | Kasir & nota: dari WO / langsung, voucher, tunai/transfer/QRIS, kembalian, nota **80mm** + PDF + tautan WhatsApp | bayar dobel ditolak; gagal simpan tidak mengubah stok |
| 6 | Laporan (filter tanggal, grafik, peringkat, CSV) + Lab Bubble Sort | omzet = jumlah transaksi lunas; urutan sesuai data |
| QA | Uji responsif desktop/tablet/HP, deploy Vercel, README | build & tes lulus; tautan Vercel aktif |

## 3. Versi Lanjutan (setelah dinilai / untuk bengkel teman)

- Reservasi stok saat WO disetujui dan pelepasannya saat dibatalkan.
- Format cetak 58mm dan A5.
- Manajemen akun karyawan lengkap (tambah, reset password, nonaktifkan).
- Audit log yang ditampilkan di UI.
- Mode gelap.
- Pengingat servis otomatis.
- Logo SVG beresolusi tinggi.

## 4. Aturan "selesai"

Sebuah phase baru disebut selesai bila kriterianya **sudah dites** (unit test,
build, dan pengecekan di browser untuk halaman). Hasil tes dilaporkan apa adanya,
termasuk yang gagal.
