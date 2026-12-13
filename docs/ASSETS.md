# Aset Visual

## Sumber

| File | Isi | Transparansi |
|---|---|---|
| `design/reference/asset-sheet-01.webp` | logo, ilustrasi utama, ikon menu, badge, sparepart, pembayaran (berlabel) | alpha asli (59% piksel transparan) |
| `design/reference/asset-sheet-02.webp` | kendaraan, perkakas, mekanik, POS, nota, notifikasi | alpha asli (45% piksel transparan) |
| `design/reference/ui-reference-model-a.webp` | kolase 9 halaman Model A | tanpa alpha, **hanya referensi** |

Ketiganya berukuran 1536×1024, dan tidak ada background checkerboard palsu.

## Proses ekstraksi

```bash
# satu kali: siapkan Python
python3 -m venv .venv-assets && .venv-assets/bin/pip install pillow numpy scipy
# peta nomor objek (untuk memilih aset)
.venv-assets/bin/python tools/assets/detect_objects.py design/reference/asset-sheet-01.webp /tmp/peta 200 3
# ekstraksi sesuai tools/assets/asset-map.json
.venv-assets/bin/python tools/assets/extract_assets.py
```

1. Objek dideteksi dari alpha channel (alpha > 200, objek berjarak ≤ 3 px digabung).
2. Setiap aset hanya mengambil piksel objek yang dipilih, sehingga potongan tetangga tidak ikut.
3. Tepi diperlebar 10 px agar bayangan lembut dan anti-alias tidak terpotong.
4. Ruang transparan 10% ditambahkan; rasio tidak diubah dan tidak ada peregangan.
5. Hasil: `public/assets/<kategori>/<id>.png` + `public/assets/asset-manifest.json`.
6. Pratinjau: `design/asset-preview/contact-sheet.png` (latar putih, krem, teal, gelap).

## Yang sengaja tidak diekstrak

Ikon menu, ikon aksi, badge status, toast, dan plat nomor **dibuat dengan Lucide
SVG / CSS** (PRD 3.4) agar tajam di semua ukuran dan mudah diubah warnanya.
Kolase UI tidak dipotong sama sekali.

## Hasil (38 file)

- branding: `servisin-logo`, `servisin-logo-light`, `servisin-logo-mono` (nota thermal),
  `servisin-mark` + `servisin-mark-light` (ikon logo saja, dipakai di logo horizontal
  sidebar: ikon + tulisan "SERVISIN" berupa teks HTML). `servisin-mark` adalah potongan
  objek ikon dari `servisin-logo` yang sudah disetujui, jadi statusnya ikut `disetujui`.
  Varian warna dibuat lewat field `"variants": ["light", "mono"]` di `asset-map.json`.
- vehicles: `vehicle-sedan-silver`, `vehicle-sedan-white`
- spareparts: `engine-oil`, `car-battery`, `oil-filter`, `brake-disc`, `car-tire`, `tire-stack`, `spark-plug`, `shock-absorber`, `air-filter`, `headlight-bulb`
- workshop: `garage-hero`, `vehicle-on-lift`, `car-service-open-hood`, `workshop-tools`, `toolbox`
- mechanics: `mechanic-staff`, `cashier-staff`, `avatar-user`
- empty-states: `empty-work-orders`, `empty-customers`, `empty-inventory`, `empty-reports`, `service-reminder`
- reports: `analytics-illustration`, `report-chart`
- pos: `receipt-qr`, `cash-register`, `receipt-printer`, `whatsapp-phone`
- payments: `pay-cash`, `pay-transfer`, `pay-qris`, `pay-wallet`

Nama file mengikuti isi gambar sebenarnya. File contoh di PRD 3.3 yang tidak ada
gambarnya (mis. `vehicle-mpv-silver`, `vehicle-suv`, `brake-pad`) **tidak dibuat**.

## Batasan yang perlu diketahui

- **Resolusi kecil**: objek berukuran 92–365 px. `recommendedMaxDisplayPx` di
  manifest adalah batas tampil 1× sebelum buram; di layar retina tampilkan ±½ ukuran itu.
  Untuk hero besar, perlu versi beresolusi lebih tinggi dari sumber aslinya.
- **Logo raster**: varian putih/hitam dibuat dari logo yang sama (hanya warna).
  Untuk hasil cetak paling tajam, idealnya logo dibuat ulang sebagai SVG.

## Status inspeksi

Contact sheet **disetujui pemilik proyek pada 2026-12-13**. Semua 38 aset kini
berstatus `disetujui` di manifest dan boleh dipakai di UI.

Status diatur lewat `defaultStatus` di `tools/assets/asset-map.json` (bisa ditimpa
per aset dengan kolom `status`). Aset yang gagal audit alpha otomatis berstatus
`ditolak-audit`, apa pun isi `defaultStatus`. Aset baru sebaiknya diberi
`"status": "menunggu-inspeksi"` sampai dicek.

Pemeriksaan otomatis (semua lolos): alpha ada, tepi gambar 100% transparan,
tidak ada latar penuh.
