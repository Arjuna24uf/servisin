# Design System — Model A (Modern Automotive)

Token didefinisikan di `src/app/globals.css` (`@theme` Tailwind v4) sehingga bisa
dipakai sebagai class, misalnya `bg-primary`, `text-ink`, `border-border`.

## Warna

| Token | Hex | Pakai untuk |
|---|---|---|
| `primary` | #0D5960 | sidebar, elemen utama |
| `teal` | #128C8C | aksen sekunder, state aktif (bukan latar teks putih kecil) |
| `navy` / `ink` | #17313C | judul & teks utama |
| `muted` | #5B6B70 | teks sekunder (5,55:1 di putih) |
| `orange` | #F28C28 | highlight, ikon, garis aksen |
| `canvas` | #F5F6F4 | latar aplikasi |
| `surface` | #FFFFFF | kartu, panel |
| `border` | #E3E8E8 | garis pemisah |
| `success` / `warning` / `danger` / `info` | PRD | ikon & badge |

### Kontras (dicek dengan rumus WCAG)

| Kombinasi | Rasio | Status |
|---|---|---|
| Putih di `primary` | 8,03 | ✅ |
| Navy di `canvas` | 12,57 | ✅ |
| Putih di `orange` #F28C28 | 2,45 | ❌ → pakai `orange-strong` #AA4F09 (5,48) |
| Navy di `orange` #F28C28 | 5,55 | ✅ alternatif tombol oranye |
| Putih di `teal` #128C8C | 4,07 | ❌ teks kecil → `teal-strong` #0F7676 (5,42) |
| Putih di `success` | 3,78 | ❌ → `success-strong` #197842 (5,52) |
| Putih di `danger` | 4,22 | ❌ → `danger-strong` #B83838 (5,74) |
| Putih di `warning` | 2,17 | ❌ → teks navy di atas warning |
| Teks `-strong` di latar `-soft` pasangannya (badge, label stok) | 4,82–4,93 | ✅ (orange, info, success, danger, warning) |
| `info-strong` | #276B9E | 5,70 di atas putih |

> Desember 2026: orange-, success-, danger-, info-, dan warning-strong digelapkan
> sedikit. Versi lama hanya 4,1–4,46:1 di atas latar `-soft` (badge status),
> kurang dari batas WCAG AA 4,5:1 untuk teks kecil.

## Font

| Peran | Font | Class |
|---|---|---|
| Judul | Plus Jakarta Sans 600–800 | `font-heading` |
| Teks, tabel, form | Inter | `font-sans` (default) |
| Plat nomor, kode WO/SPR, nominal nota | JetBrains Mono 500/700 | `font-mono` + `.tabular` |

## Bentuk

- Kartu: radius 16px (`rounded-card`), bayangan lembut `shadow-card`.
- Kontrol (input, tombol): radius 10px (`rounded-control`), tinggi minimal 44px.

## Responsif & jarak

| Layar | Lebar | Navigasi | Tata letak Beranda |
|---|---|---|---|
| HP | < 768px (`md` ke bawah) | Navigasi bawah + lembar "Lainnya", logo di header | 1 kolom; KPI 2×2 ringkas; status 3 + 2 kotak; Servis Berjalan = kartu |
| Tablet | 768–1279px (`md`–`xl`) | Sidebar ikon (tooltip) | KPI 2 kolom (≥ 1024px: Omzet kiri + 2×2 kanan); status 5 kotak; Servis Berjalan = kartu 2 kolom (< 1024px) atau tabel |
| Desktop | ≥ 1280px (`xl`) | Sidebar penuh + ilustrasi mobil (bila tinggi layar ≥ 760px) | Omzet + 2×2; status 5 kolom mendatar; tabel 6 kolom |

- Jarak: 8px (kecil), 16px (standar, juga jarak antar-bagian di HP), 24px (antar-bagian di tablet/desktop).
- Padding halaman: 16px HP, 24px tablet, 32px desktop. Padding kartu: 16px HP, 20px tablet/desktop (komponen `Card`).
- Area sentuh minimal 44px (tab navigasi bawah 56px). Konten HP diberi jarak bawah setinggi navigasi + `env(safe-area-inset-bottom)`.
- Angka KPI 26–28px, Omzet 32–40px (satu angka utama per layar). Teks isi 14px, keterangan 12px; label tidak dikecilkan di bawah 13px demi memuatkan kolom.
- Setiap angka menyebut satuannya: "mobil", "WO", "transaksi", satuan sparepart dari data barang.

## Badge status Work Order

| Status | Latar | Teks/ikon |
|---|---|---|
| Antre | `neutral-soft` | `ink` |
| Tunggu ACC | `orange-soft` | `orange-strong` |
| Dikerjakan | `info-soft` | `info-strong` |
| Selesai | `success-soft` | `success-strong` |
| Lunas | `primary` | putih |

## Ikon

Lucide untuk navigasi, aksi, tabel, dan badge. Ilustrasi 3D dari asset sheet hanya
untuk empty state, hero login, kategori sparepart, dan metode bayar (lihat `ASSETS.md`).

## Token tambahan (Phase 1)

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `primary-hover` | #13707A | hover menu sidebar |
| `orange-strong-hover` | #9C4808 | hover tombol utama (putih di atasnya 6,28:1) |
| `danger-strong-hover` | #A83232 | hover tombol bahaya |
| `warning-strong` | #925F11 | ikon/teks peringatan di atas putih (5,43:1) dan di atas `warning-soft` (4,86:1) |
| `border-strong` | #C9D3D3 | garis input saat hover |
| `placeholder` | #7B8A8F | teks placeholder input (3,57:1; placeholder bukan isi) |

Teks menu sidebar memakai putih 85% di atas `primary` (±6,3:1); subjudul logo
putih 75%.
