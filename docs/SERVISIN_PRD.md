# SERVISIN
## PRODUCT REQUIREMENTS DOCUMENT (PRD) & MASTER DEVELOPMENT PROMPT

> Disimpan apa adanya dari dokumen pemilik proyek. Keputusan yang menyesuaikan
> isi PRD ini (stack, font, regex HP, kontras warna, ruang lingkup versi tugas)
> dicatat di `docs/ARCHITECTURE.md` bagian "Catatan Keputusan".

**Product:** SERVISIN — Aplikasi Kasir dan Manajemen Bengkel Mobil  
**Category:** Automotive Workshop Management System / Point of Sale  
**Target Users:** Bengkel mobil kecil hingga menengah  
**Primary Language:** Bahasa Indonesia  
**Design Direction:** Model A — Modern Automotive  
**Platform:** Responsive Web Application  
**Primary Priorities:** Operational efficiency, accurate transactions, reliable inventory, role-based access, and professional UI/UX.

---

# PART 1 — PRODUCT VISION

## 1.1 Product Overview

SERVISIN adalah aplikasi kasir dan manajemen bengkel mobil yang membantu pemilik bengkel dan kasir mengelola seluruh aktivitas operasional dalam satu sistem.

Aplikasi harus menggantikan proses manual seperti:
- Pencatatan kendaraan menggunakan buku.
- Pembuatan nota tulisan tangan.
- Penghitungan biaya servis manual.
- Pemantauan stok sparepart secara terpisah.
- Pencarian riwayat kendaraan secara manual.
- Pembuatan laporan penjualan secara manual.

SERVISIN mengintegrasikan proses penerimaan kendaraan, pelanggan, work order, pekerjaan mekanik, pembayaran, nota, inventaris, dan laporan.

## 1.2 Core Product Goals

1. Mempercepat proses kendaraan masuk.
2. Mengurangi kesalahan perhitungan transaksi.
3. Menghindari penjualan sparepart melebihi stok.
4. Memudahkan pencarian riwayat servis kendaraan.
5. Memantau pekerjaan mekanik dan work order.
6. Menghasilkan laporan operasional dan finansial.
7. Menyediakan hak akses berbeda untuk admin dan kasir.
8. Menyediakan simulasi algoritma Bubble Sort yang dapat dipahami dan diuji.

## 1.3 User Roles

### Admin / Pemilik Bengkel

Admin memiliki akses penuh:
- Dashboard.
- Pelanggan dan kendaraan.
- Work Order.
- Kasir dan transaksi.
- Gudang dan sparepart.
- Jasa servis.
- Laporan.
- Lab Bubble Sort.
- Pengaturan.
- Manajemen akun karyawan.

### Kasir

Kasir memiliki akses operasional:
- Dashboard sesuai hak akses.
- Registrasi kendaraan masuk.
- Data pelanggan dan kendaraan.
- Membuat dan memperbarui Work Order sesuai izin.
- Membuka halaman kasir.
- Memproses pembayaran.
- Mencetak dan mengirim nota.

Kasir tidak boleh mengakses:
- Laporan finansial lengkap.
- Pengelolaan akun karyawan.
- Perubahan harga modal sparepart.
- Pengaturan penting bengkel.
- Penghapusan data transaksi.
- Fungsi administratif lain tanpa izin.

**Security rule:** pembatasan role wajib diterapkan pada navigasi, halaman, API/backend, dan operasi database. Menyembunyikan menu saja tidak cukup.

---

# PART 2 — DESIGN SYSTEM

## 2.1 Final Visual Direction

Gunakan Model A — Modern Automotive sebagai identitas visual final.

Karakter desain:
- Profesional.
- Bersih.
- Modern.
- Ramah untuk kasir.
- Tidak terlalu ramai.
- Mudah dipahami pengguna nonteknis.
- Berorientasi pada kecepatan operasional.

Jangan menggunakan tema yang terlalu gelap, terlalu futuristik, atau terlalu banyak elemen dekoratif.

## 2.2 Color Palette

Gunakan token warna konsisten berikut sebagai baseline:

| Token | Warna | Penggunaan |
|---|---|---|
| Primary | #0D5960 | Sidebar dan elemen utama |
| Teal | #128C8C | CTA sekunder dan active states |
| Dark Navy | #17313C | Judul dan teks kuat |
| Orange | #F28C28 | CTA utama dan highlight |
| Canvas | #F5F6F4 | Background aplikasi |
| Surface | #FFFFFF | Kartu dan panel |
| Border | #E3E8E8 | Garis pemisah |
| Success | #219653 | Berhasil dan lunas |
| Warning | #E9A23B | Menunggu dan peringatan |
| Danger | #D94848 | Error dan stok bermasalah |
| Info | #368CCB | Informasi |

Orange digunakan secara terukur. Jangan menjadikan seluruh tombol, kartu, dan navigasi berwarna orange.

## 2.3 Typography

Gunakan:
- Inter atau Instrument Sans untuk body.
- Satoshi atau Plus Jakarta Sans untuk heading.

Utamakan keterbacaan angka, tabel, nominal transaksi, dan nomor polisi.

## 2.4 Global Application Layout

### Desktop

Sidebar kiri:
1. Logo SERVISIN.
2. Beranda.
3. Pelanggan & Kendaraan.
4. Work Order (WO).
5. Kasir / Transaksi.
6. Gudang (Sparepart & Jasa).
7. Laporan.
8. Lab Bubble Sort.
9. Pengaturan.

Sidebar menggunakan dark teal dengan active navigation yang jelas.

Header:
- Global search.
- Notification.
- Avatar pengguna.
- Nama pengguna.
- Role pengguna.
- Dropdown profile.

Main content menggunakan background off-white dengan rounded white cards, soft shadows, dan spacing konsisten.

### Responsive

Sediakan tiga breakpoint:
- Desktop: sidebar tetap terlihat.
- Tablet: sidebar dapat dipadatkan.
- Mobile: gunakan navigation drawer atau bottom navigation yang disesuaikan dengan jumlah halaman.

Jangan memaksakan tabel desktop ke layar kecil. Ubah menjadi card/list yang mudah dibaca.

---

# PART 3 — ASSET MANAGEMENT & IMAGE QUALITY CONTROL

## 3.1 Supplied Reference Assets

Gunakan tiga gambar yang diberikan pengguna:

1. UI reference collage: referensi layout seluruh halaman.
2. Asset Sheet 01: logo, ilustrasi utama, ikon navigasi, badge status, sparepart, pembayaran, dan elemen UI.
3. Asset Sheet 02: kendaraan, tools, mekanik, POS, sparepart, nota, notifikasi, laporan, dan ilustrasi pendukung.

UI reference collage adalah sumber arahan desain, bukan gambar yang boleh dipotong menjadi background halaman.

Dua asset sheet adalah sumber gambar individual yang harus diproses sebelum digunakan.

## 3.2 Asset Extraction Requirements

Lakukan proses ekstraksi gambar secara terkontrol.

WAJIB:

1. Periksa setiap asset sheet pada resolusi asli.
2. Identifikasi batas setiap objek secara individual.
3. Tentukan bounding box setiap aset secara manual atau dengan image-processing yang telah diverifikasi.
4. Crop satu objek pada satu file terpisah.
5. Pertahankan alpha channel.
6. Pertahankan seluruh bagian objek, termasuk roda, spion, ujung alat, bayangan, dan detail kecil.
7. Sisakan ruang transparan sekitar 8–12% di sekitar objek.
8. Jangan memotong terlalu dekat dengan siluet objek.
9. Jangan mengubah rasio aspek.
10. Jangan meregangkan objek.
11. Jangan menghilangkan detail untuk membuat gambar terlihat lebih sederhana.
12. Periksa hasil pada background putih, cream, teal, dan gelap.

Jangan menggunakan checkerboard sebagai background gambar. Checkerboard hanyalah pola untuk memvisualisasikan transparansi.

Jangan menggunakan seluruh asset sheet sebagai satu image sprite dengan CSS background positioning untuk ilustrasi utama.

Jangan menggunakan `object-fit: cover` pada objek kendaraan atau sparepart karena dapat memotong bagian gambar.

Gunakan:
- `object-fit: contain`
- `object-position: center`
- Natural aspect ratio
- Container yang fleksibel
- Padding transparan yang cukup

Jika sebuah gambar memiliki alpha channel rusak atau background palsu, lakukan proses background removal dan inspeksi tepi sebelum memasukkannya ke proyek.

## 3.3 Asset Directory

Susun asset dengan struktur:

```text
public/
└── assets/
    ├── branding/
    │   └── servisin-logo.png
    ├── vehicles/
    │   ├── vehicle-mpv-silver.png
    │   ├── vehicle-suv.png
    │   └── vehicle-sedan.png
    ├── spareparts/
    │   ├── oil-filter.png
    │   ├── engine-oil.png
    │   ├── brake-pad.png
    │   ├── air-filter.png
    │   ├── spark-plug.png
    │   ├── car-battery.png
    │   └── car-tire.png
    ├── workshop/
    │   ├── garage-hero.png
    │   └── workshop-tools.png
    ├── mechanics/
    │   ├── mechanic-admin.png
    │   └── mechanic-staff.png
    ├── empty-states/
    │   ├── empty-work-orders.png
    │   ├── empty-customers.png
    │   ├── empty-inventory.png
    │   └── empty-reports.png
    └── reports/
        └── analytics-illustration.png
```

Adjust directory contents based on the actual supplied assets. Do not invent filenames for images that have not been extracted.

Create an `asset-manifest.json` that records:
- Asset ID.
- File path.
- Original source sheet.
- Original bounding box.
- Export dimensions.
- Alpha transparency status.
- Intended module.
- Recommended display size.

## 3.4 Image Quality Audit

Every extracted image must pass these checks:

- No cropped wheels or body panels.
- No missing sparepart components.
- No white or gray checkerboard remnants.
- No accidental background pixels.
- No jagged cutout edges.
- No distorted proportions.
- No duplicated object fragments.
- No visible source-sheet labels.
- No unnecessary decorative elements.

Create a visual contact sheet of the extracted files for human approval.

Do not begin mass integration until the extracted asset library passes inspection.

Use image assets only where they add visual value. Navigation icons, table icons, status labels, buttons, and small UI symbols should primarily use Lucide SVG icons or CSS components, not oversized raster images.

---

# PART 4 — APPLICATION MODULES

# 4.1 LOGIN

Page title:

**Masuk ke SERVISIN**

Description:

"Kelola operasional bengkel dengan lebih mudah, cepat, dan terstruktur."

Components:
- SERVISIN logo.
- Email input.
- Password input.
- Show/hide password.
- Remember me.
- Login button.
- Forgot password link, only when a real recovery flow exists.

Login states:
1. Normal.
2. Email validation error.
3. Incorrect password.
4. Account inactive.
5. Loading.
6. Successful login.

Validation:
- Valid email format.
- Password minimum 8 characters.
- Password must include uppercase, lowercase, and number.

Use generic authentication errors that do not reveal whether an account exists.

After successful authentication, redirect the user according to their role.

# 4.2 DASHBOARD

Page title:

**Selamat Datang, [Nama Pengguna]**

Subtitle:

"Pantau operasional bengkel, work order, dan transaksi hari ini."

### A. Header Actions

- Date selector.
- + Mobil Masuk.
- Buka Kasir.

Additional admin action:
- Buat Work Order.
- Tambah Sparepart.

### B. KPI Cards

Display:
1. Omzet Hari Ini.
2. Target Harian.
3. Total Mobil di Bengkel.
4. Jumlah WO Aktif.
5. Transaksi Hari Ini.

Show comparisons with previous day where valid.

Do not use arbitrary random figures. All KPI values must be derived from actual or clearly identified demo data.

### C. Work Order Overview

Display five status groups:

- Antre.
- Tunggu ACC.
- Dikerjakan.
- Selesai.
- Lunas.

Show count per status.

### D. Current Service List

Columns:
- Plat Nomor.
- Kendaraan.
- Pekerjaan.
- Mekanik.
- Progress.

### E. Sparepart Terlaris

Show product ranking:
- Product name.
- Quantity sold.
- Ranking position.

Sort using the Bubble Sort implementation required in this project.

### F. Stok Menipis

Display spareparts whose current available stock is less than or equal to the minimum stock threshold.

Include:
- Product.
- Current stock.
- Minimum stock.
- Warning status.
- Link to Gudang.

### G. Empty State

For a new workshop with no transactions:
- Display zero revenue.
- Display zero active work orders.
- Show a useful empty state.
- Provide one or two relevant actions.
- Do not show fake charts as actual financial performance.

# 4.3 PELANGGAN & KENDARAAN

Page title:

**Pelanggan & Kendaraan**

Tabs:
1. Pelanggan.
2. Kendaraan.

### A. Customer Table

Columns:
- Nama.
- Nomor HP.
- Email.
- Jumlah Mobil.
- Servis Terakhir.
- Actions.

Features:
- Search by name.
- Search by phone.
- Sorting.
- Pagination.
- Add customer.
- Edit customer.
- Customer detail.

Sorting requirements:
- Use Bubble Sort for the specified sortable customer list.
- Support ascending and descending order.
- Show active sort direction.

### B. Customer Fields

- Nama.
- No HP.
- Email (optional).
- Alamat.

### C. Vehicle Fields

- Plat Nomor.
- Merek.
- Model.
- Tahun.
- Warna.
- VIN / Nomor Rangka.
- Kilometer Terakhir.
- Pemilik.

### D. Vehicle Detail

Display:
- Vehicle image.
- Plat number.
- Brand/model.
- Year.
- Color.
- VIN.
- Last recorded mileage.
- Owner.

Create a service history timeline containing:
- Date.
- Mileage.
- Work performed.
- Total cost.
- WO reference.
- Status.

### E. Next Service Reminder

Display:
- Recommended next service mileage.
- Recommended next service date.
- Reminder status.

Never create a reminder date or mileage without a saved service record or an explicit recommendation.

### F. Vehicle Registration Flow

1. User enters license plate.
2. System searches existing records.
3. If found, display existing customer and vehicle.
4. If not found, offer customer and vehicle registration.
5. Validate all mandatory fields.
6. Save records.
7. Allow the user to continue creating a Work Order.

# 4.4 WORK ORDER

Page title:

**Work Order (WO)**

Subtitle:

"Kelola dan pantau progres pekerjaan servis kendaraan."

### A. Kanban Board

Create five visually distinct columns:

1. Antre.
2. Tunggu ACC.
3. Dikerjakan.
4. Selesai.
5. Lunas.

Each card displays:
- WO number.
- Plate number.
- Vehicle.
- Customer.
- Complaint.
- Assigned mechanic.
- Entry date.
- Estimated cost.
- Status.

Use subtle and consistent status colors:

- Antre: neutral gray.
- Tunggu ACC: orange.
- Dikerjakan: blue.
- Selesai: green.
- Lunas: dark teal/green.

### B. Create Work Order

Form fields:

**Vehicle Information**
- Search plate number.
- Customer.
- Vehicle details.
- Current odometer.

**Service Information**
- Customer complaint.
- Service items.
- Sparepart items.
- Quantity.
- Assigned mechanic.
- Estimated completion time.

**Price Calculation**
- Labor subtotal.
- Sparepart subtotal.
- Discount, if applicable.
- Estimated total.

Actions:
- Cancel.
- Save Draft.
- Send Estimate via WhatsApp.
- Submit Work Order.

### C. Customer Approval

Approval choices:
- Menunggu ACC.
- Disetujui.
- Ditolak.

Record:
- Approval status.
- Approval timestamp.
- Approval notes.

WhatsApp estimate functionality should generate a prefilled message and open the WhatsApp share link. Do not claim that WhatsApp acceptance is automatically verified.

### D. Work Order Detail

Tabs:
1. Informasi Kendaraan.
2. Detail Pekerjaan.
3. Item Jasa dan Sparepart.
4. Status dan Riwayat.
5. Catatan.

Show a chronological status history.

### E. State Transition

Allowed primary workflow:

Antre → Tunggu ACC → Dikerjakan → Selesai → Lunas.

An additional `Dibatalkan` state may exist as a terminal state, with a cancellation reason.

Important accounting distinction:

Keep work progress and payment state separate in the domain model:

- Work status: antre, awaiting approval, in progress, completed, cancelled.
- Payment status: unpaid, paid.

The UI may display the five requested Kanban groups, including Lunas, but a completed WO should only appear in Lunas once its payment is successfully recorded.

Do not mark an unpaid work order as paid.

### F. Insufficient Stock

When sparepart stock is insufficient:
- Reject the operation safely.
- Display the current available quantity.
- Do not create a partially saved Work Order.
- Release any stock reservation if a transaction fails.

# 4.5 KASIR / TRANSAKSI

Page title:

**Kasir / Transaksi**

This is the most important operational page.

Prioritize speed, clarity, large touch targets, and accurate financial calculations.

### A. Transaction Modes

Tabs:
1. Dari Work Order.
2. Transaksi Langsung.

### B. From Work Order

Allow selection of a completed Work Order that has not yet been paid.

Display:
- WO number.
- Plate number.
- Vehicle.
- Customer.
- Service items.
- Sparepart items.

### C. Direct Sale

Allow sparepart-only transactions without creating a Work Order.

### D. Item Table

Columns:
- Item.
- Type.
- Quantity.
- Unit Price.
- Subtotal.
- Remove action.

Subtotal formula:

`subtotal = quantity × unitPrice`

Total formula:

`total = subtotal - discount`

All monetary calculations must use integer Rupiah values.

Use explicit rounding rules if percentage-based discounts are introduced.

### E. Voucher Validation

Voucher input:
- Voucher code.
- Apply button.
- Discount result.
- Validation status.

Invalid voucher:
"Voucher tidak berlaku"

Voucher code pattern:
`^[A-Z0-9]{4,12}$`

Voucher validity should be checked against actual voucher records:
- Active status.
- Valid date.
- Minimum transaction amount, if applicable.
- Discount limit.

### F. Payment

Display:
- Subtotal.
- Discount.
- Total.
- Payment method.
- Amount received.
- Change.

Payment methods:
1. Tunai.
2. Transfer.
3. QRIS.

Provide quick cash buttons:
- Uang Pas.
- Rp50.000.
- Rp100.000.
- Rp200.000.
- Rp500.000.

For cash:

`change = amountReceived - total`

For non-cash payment, do not invent an automated gateway confirmation. Require the appropriate payment confirmation according to the implemented payment process.

### G. Validation

- Amount received cannot be empty.
- Amount received must be numeric.
- Amount received cannot be lower than the total for cash payments.
- Discount cannot exceed the permitted total.
- Inventory cannot go below zero.
- A completed WO cannot be paid twice.

### H. Payment Result

Success flow:
1. Validate all inputs.
2. Revalidate stock and WO payment status on the server.
3. Save payment and invoice records atomically.
4. Update stock movements.
5. Mark the WO payment state as paid.
6. Display payment confirmation.
7. Open the receipt page.

Only show success after the database transaction is committed.

### I. Error States

Use user-friendly error messages:

| Error | Message |
|---|---|
| Insufficient cash | Uang kurang Rp50.000 |
| Invalid numeric input | Isi pakai angka saja |
| Insufficient stock | Stok Filter Oli tinggal 2 |
| Invalid voucher | Voucher tidak berlaku |
| Save failure | Gagal menyimpan, coba lagi |
| Already paid | Transaksi ini sudah lunas |
| Database conflict | Data berubah, periksa kembali sebelum melanjutkan |

Use toast for brief notifications and modal for critical actions.

# 4.6 NOTA / RECEIPT

Create a dedicated receipt page.

### Receipt Information

- Workshop name.
- Workshop address.
- Workshop telephone.
- Logo.
- Invoice number.
- WO number.
- Transaction date.
- License plate.
- Vehicle.
- Customer.
- Odometer.
- Service items.
- Sparepart items.
- Subtotal.
- Discount.
- Total.
- Payment method.
- Amount received.
- Change.
- Cashier name.
- Next service recommendation.

### Print Formats

Support:
- 58mm thermal receipt.
- 80mm thermal receipt.
- A5 paper.

Use correct print styles and avoid clipping content.

Actions:
- Cetak Nota.
- Kirim WhatsApp.
- Unduh PDF.
- Kembali.

WhatsApp uses a prefilled invoice summary link. Do not claim automatic message delivery.

PDF export must include all line items and totals.

# 4.7 GUDANG — SPAREPART & JASA

Page title:

**Gudang (Sparepart & Jasa)**

Tabs:
1. Sparepart.
2. Jasa Servis.

### A. Sparepart Table

Columns:
- Kode.
- Nama.
- Kategori.
- Stok.
- Stok Minimum.
- Harga Beli.
- Harga Jual.
- Status.
- Actions.

Actions:
- Tambah Sparepart.
- Edit.
- Tambah Stok.
- Arsipkan.

### B. Sparepart Fields

- Code.
- Name.
- Category.
- Current stock.
- Minimum stock.
- Purchase price.
- Selling price.
- Unit.
- Active status.

Sparepart codes follow:

`SPR-001`

Validation pattern:

`^SPR-\d{3}$`

### C. Stock Management

Maintain stock movement history:
- Stock in.
- Stock out.
- Purchase adjustment.
- Sale.
- WO usage.
- Return, when supported.

Every stock movement must include:
- Date.
- Quantity.
- Movement type.
- Reference.
- Responsible user.
- Description.

Prevent negative stock.

### D. Service Catalog

Fields:
- Service code.
- Service name.
- Price.
- Estimated duration.
- Description.
- Active status.

Code format:

`JSA-001`

Validation:

`^JSA-\d{3}$`

Examples:
- Servis Berkala.
- Ganti Oli.
- Tune Up.
- Service AC.
- Ganti Kampas Rem.
- Spooring & Balancing.

### E. Sorting

Support ascending and descending sorting for:
- Name.
- Stock.
- Purchase price.
- Selling price.

Use the specified Bubble Sort implementation for required sortable lists.

# 4.8 LAPORAN

Page title:

**Laporan Operasional**

Filters:
- Hari Ini.
- Minggu Ini.
- Bulan Ini.
- Custom Date Range.

### A. KPI

Display:
- Total Omzet.
- Total Transaksi.
- Rata-rata Transaksi.
- Jumlah Mobil Diservis.
- Total WO.

### B. Charts

Display:
- Daily Revenue.
- Transaction Trend.
- Sparepart Sales.
- Service Revenue.

Use clear chart legends, labels, and tooltips.

### C. Ranked Data

Required ranking:
1. Sparepart Terlaris.
2. Jasa Terlaris.
3. Mekanik Tersibuk.
4. Pelanggan Paling Sering Datang.

Allow:
- Ascending.
- Descending.

Use Bubble Sort for required rankings.

### D. Export CSV

Support exporting reports to CSV.

Include:
- Correct column headers.
- UTF-8 encoding.
- Indonesian Rupiah values.
- Valid date formats.
- Consistent data filters.

Handle export failure using try/catch.

Error message:

"Ekspor gagal, coba lagi."

# 4.9 LAB BUBBLE SORT

Page title:

**Lab Bubble Sort**

This module demonstrates the Bubble Sort algorithm visually and interactively.

### A. Data

Use actual aggregated sparepart sales as an example dataset, with an optional demo dataset.

Example:

`[38, 31, 47, 25, 62]`

### B. Visualization

Render a bar chart.

Each bar displays:
- Value.
- Sparepart name, if available.
- Current state.

Color meanings:
- Orange: currently being compared.
- Green: sorted and in final position.
- Gray/teal: not yet sorted.

### C. Controls

- Langkah Berikut.
- Putar Otomatis.
- Reset.
- Acak Ulang.
- Urutan Naik.
- Urutan Turun.

### D. Counters

Display:
- Jumlah Putaran.
- Jumlah Perbandingan.
- Jumlah Penukaran.

### E. Explanation

Show an explanation for every comparison.

Example:

`38 > 31 → ditukar`

### F. Source Code Panel

Display a readable Bubble Sort implementation.

Pseudocode:

```javascript
function bubbleSort(data, ascending = true) {
  const result = [...data];
  let comparisons = 0;
  let swaps = 0;

  for (let i = 0; i < result.length - 1; i++) {
    for (let j = 0; j < result.length - 1 - i; j++) {
      comparisons++;

      const shouldSwap = ascending
        ? result[j] > result[j + 1]
        : result[j] < result[j + 1];

      if (shouldSwap) {
        [result[j], result[j + 1]] =
          [result[j + 1], result[j]];

        swaps++;
      }
    }
  }

  return { result, comparisons, swaps };
}
```

Do not use native `Array.sort()` as a substitute for Bubble Sort in required educational sorting operations.

The implementation must also support step-by-step execution, not only return the final sorted array.

# 4.10 PENGATURAN

Page title:

**Pengaturan**

### A. Profil Bengkel

Fields:
- Nama Bengkel.
- Logo Bengkel.
- Nomor Telepon.
- Alamat.
- Target Omzet Harian.

The logo must be used consistently on generated receipts.

### B. Employee Management

Admin only.

Fields:
- Employee name.
- Email/login identifier.
- Password.
- Role.
- Active status.

Actions:
- Add employee.
- Edit employee.
- Reset password.
- Deactivate account.

Do not allow unauthorized privilege escalation.

### C. Appearance

- Light Mode.
- Dark Mode.

Keep the default Model A design.

---

# PART 5 — FORM VALIDATION

Use both frontend and backend/server validation.

Validation rules must be consistent.

| Field | Validation Pattern |
|---|---|
| Plat nomor | `^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,3}$` |
| No HP | `^(?:08|62)\d{8,11}$` |
| Email | Standard email format |
| Password | Minimum 8 characters; uppercase, lowercase, and number |
| VIN | `^[A-HJ-NPR-Z0-9]{17}$` |
| Kode sparepart | `^SPR-\d{3}$` |
| Kode jasa | `^JSA-\d{3}$` |
| Voucher | `^[A-Z0-9]{4,12}$` |
| Nama | Letters, spaces, apostrophes, and reasonable name punctuation |

Additional requirements:
- Normalize plate numbers before comparison.
- Trim unnecessary whitespace.
- Preserve the correct user-entered display format.
- Provide inline validation.
- Do not show error messages before the user has had a reasonable chance to complete input.
- Validate values again on the server.

### Input States

Every critical form input must support:

1. Normal.
2. Focus.
3. Valid.
4. Error.
5. Disabled.
6. Loading, where applicable.

Examples:

Valid:
- Green border or check.
- Clear confirmation.

Error:
- Red border.
- Error message under the field.
- No layout shift that hides nearby fields.

---

# PART 6 — TRY/CATCH & ERROR HANDLING

Use try/catch for asynchronous operations and unexpected failures.

Required scenarios:

1. Insufficient stock.
2. Insufficient cash.
3. Invalid voucher.
4. Database save failure.
5. CSV export failure.
6. Invalid restore/import file, if added later.
7. Concurrent payment attempt.
8. Invalid status transition.

Use domain-specific errors for expected business-rule failures.

Use try/catch around:
- Database operations.
- API calls.
- File export.
- Receipt generation.
- Backup/restore operations.
- External integrations.

Do not hide errors silently.

Do not display raw stack traces to users.

Log technical details safely without exposing financial or personal data unnecessarily.

Every failure must leave the application in a consistent state.

---

# PART 7 — BUSINESS LOGIC & DATA INTEGRITY

This section is mandatory. The application must not be a collection of disconnected UI pages.

## 7.1 Core Entities

Recommended data entities:

1. Users.
2. Roles.
3. Workshop Settings.
4. Customers.
5. Vehicles.
6. Mechanics.
7. Spareparts.
8. Services.
9. Work Orders.
10. Work Order Items.
11. Work Order Status History.
12. Vouchers.
13. Transactions.
14. Transaction Items.
15. Payments.
16. Inventory Movements.
17. Service Reminders.
18. Audit Logs.

Use primary keys, foreign keys, timestamps, and appropriate indexes.

## 7.2 Important Relationship Rules

- One customer may own multiple vehicles.
- One vehicle belongs to one customer at a time.
- One vehicle can have many Work Orders.
- One Work Order contains multiple service and sparepart items.
- One mechanic can be assigned to multiple Work Orders.
- A paid Work Order must have a valid payment record.
- Every inventory adjustment must have a stock movement reference.
- Every invoice must have a unique identifier.

## 7.3 Stock Integrity

Prevent negative stock.

For multi-user operation:
- Recheck current stock before completing the transaction.
- Use a database transaction for stock deduction and payment.
- Use appropriate row locking or atomic conditional updates to prevent simultaneous sales from overselling stock.
- If saving fails, roll back all affected records.

When a WO is approved and work begins, sparepart reservation can be applied according to the chosen inventory policy.

If the WO is cancelled, release reserved stock.

Do not deduct the same sparepart twice.

## 7.4 Price Integrity

Snapshot item prices when the Work Order is accepted or when the transaction is finalized.

Changing a sparepart's current selling price must not rewrite historical invoices.

## 7.5 Financial Integrity

Use integer Rupiah values internally.

Do not calculate transaction amounts with imprecise floating-point arithmetic.

Ensure:

`Subtotal = Σ(quantity × unitPrice)`

`Total = Subtotal - Discount`

`Change = Amount Received - Total`

Never allow a negative payable total.

## 7.6 Payment Integrity

A successful payment must:
- Create a payment record.
- Create a transaction record.
- Update the WO payment status.
- Update stock movement records.
- Preserve invoice history.

These operations must be committed atomically.

A duplicate payment request must not charge the same WO twice.

---

# PART 8 — TECHNICAL ARCHITECTURE

## 8.1 First Instruction: Inspect the Existing Project

Before writing code:

1. Inspect the project directory.
2. Identify current frontend and backend technologies.
3. Identify the existing database.
4. Inspect routes and existing components.
5. Check installed dependencies.
6. Identify existing assets.
7. Report missing capabilities.

Do not replace a working project architecture just to follow a preferred template.

## 8.2 Recommended Greenfield Architecture

If this is a new project without an existing stack, use a maintainable architecture such as:

**Frontend**
- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Reusable UI components.
- React Router.
- Lucide icons.
- Recharts for analytics.

**Backend**
- Node.js.
- Express.
- TypeScript.
- Validated API schemas.
- Centralized error handling.

**Database**
- PostgreSQL for multi-user operational data.
- Prisma ORM or an equivalent maintained data-access layer.
- Relational constraints and indexes.

If the project is intended to run on one local workstation only, evaluate SQLite as an alternative.

Do not use localStorage as the sole source of truth for a multi-user production POS.

Do not place database passwords, private API keys, or administrative secrets in frontend code.

## 8.3 Architecture Separation

Separate:

- Presentation/UI.
- Application/use cases.
- Domain/business rules.
- Database/persistence.
- External integrations.

A React component should not directly contain all inventory calculations, payment logic, and database operations.

Keep Bubble Sort as a reusable tested algorithm module.

---

# PART 9 — SECURITY & ACCESSIBILITY

Security requirements:
- Passwords must be securely hashed.
- Authentication must be implemented properly.
- Role permission must be checked server-side.
- API routes must verify authorization.
- Validate all submitted data.
- Prevent unauthorized price and inventory changes.
- Protect destructive actions.
- Maintain transaction audit history.
- Do not expose passwords or secrets in logs.

Accessibility:
- Clear labels for all form controls.
- Keyboard navigation.
- Visible focus state.
- Appropriate contrast.
- Readable tables.
- Accessible modal dialogs.
- Tooltips for icon-only buttons.

---

# PART 10 — RESPONSIVE DESIGN

## Desktop

Prioritize:
- Data density without clutter.
- Visible work-order columns.
- Clear transaction summary.
- Readable inventory tables.
- Efficient cashier workflow.
- Consistent sidebar.

## Tablet

Optimize:
- Kanban column width.
- Cashier payment panel.
- Table overflow.
- Form arrangement.

## Mobile

Optimize:
- Vehicle registration.
- Work Order details.
- Customer search.
- Cashier actions.
- Receipt viewing.
- Inventory lookup.

Do not let sticky navigation or bottom bars cover the payment button or input fields.

---

# PART 11 — DEMO DATA

Create a consistent fictional demo dataset for testing.

Example:

**Workshop**
Bengkel Servisin

**Customers**
- Budi Santoso.
- Rizki Pratama.
- Andi Setiawan.
- Dewi Lestari.

**Vehicles**
- Toyota Avanza.
- Honda HR-V.
- Mitsubishi Xpander.
- Toyota Rush.

**Spareparts**
- Filter Oli.
- Oli Mesin 10W-40.
- Kampas Rem.
- Filter Udara.
- Busi.
- Aki Mobil.

**Services**
- Servis Berkala.
- Ganti Oli.
- Tune Up.
- Service AC.
- Ganti Kampas Rem.

All demo data must:
- Be internally consistent.
- Be clearly marked as demo.
- Not be treated as real workshop records.
- Not overwrite real user data.

Use the same demo data across Dashboard, WO, Kasir, Gudang, and Laporan.

---

# PART 12 — TESTING & ACCEPTANCE CRITERIA

The project is not complete merely because the pages look correct.

## 12.1 Authentication

- Admin can sign in.
- Kasir can sign in.
- Incorrect credentials are rejected.
- Inactive users cannot sign in.
- Unauthorized roles cannot access protected operations.

## 12.2 Customer & Vehicle

- Customer can be created.
- Existing vehicle can be found by plate.
- New vehicle can be registered.
- Invalid plate and VIN are rejected.
- Vehicle history is correctly associated.

## 12.3 Work Order

- WO can be created.
- Estimated costs are calculated correctly.
- Customer approval is recorded.
- Status transitions follow the permitted workflow.
- Status history is preserved.
- Insufficient stock is handled correctly.
- Cancelled WO does not generate paid revenue.

## 12.4 Cashier

- Completed unpaid WO can be selected.
- Direct sparepart sale works.
- Discount is correctly calculated.
- Cash change is correct.
- Insufficient cash is rejected.
- Duplicate payment is prevented.
- Successful payment updates all relevant records.

## 12.5 Inventory

- Sparepart can be created and edited.
- Stock in/out works.
- Low-stock alert appears correctly.
- Stock cannot become negative.
- Failed operations do not partially update inventory.

## 12.6 Receipt

- Invoice information is complete.
- 58mm and 80mm print layouts work.
- A5 print works.
- PDF output does not crop content.
- WhatsApp message is prefilled correctly.

## 12.7 Reports

- Revenue matches paid transactions.
- Date filters work correctly.
- Ranking values match source data.
- CSV export works.
- Export error state works.

## 12.8 Bubble Sort

- Ascending order works.
- Descending order works.
- Comparison counters are correct.
- Swap counters are correct.
- Each step is explained.
- The visualization reaches the correct final result.

## 12.9 Image QA

Test every extracted image:
- Correct file path.
- Correct image.
- Complete object.
- Correct aspect ratio.
- Correct alpha transparency.
- No cropped details.
- No accidental checkerboard remnants.
- No distorted proportions.

## 12.10 Responsive QA

Test:
- Desktop.
- Tablet.
- Mobile.

No major overflow, overlapping controls, broken table layouts, or hidden critical actions.

---

# PART 13 — DEVELOPMENT PHASES

Do not implement the entire product in one uncontrolled operation.

Follow these phases.

### Phase 0 — Project Audit & Foundation
- Inspect repository.
- Confirm architecture.
- Set project structure.
- Establish design tokens.
- Review all supplied assets.
- Build asset manifest.
- Establish database design.
- Define acceptance criteria.

Exit: architecture and asset plan documented.

### Phase 1 — UI Foundation
- Login.
- Global sidebar.
- Header.
- Responsive layouts.
- Shared form components.
- Status badges.
- Toast and modal.
- Dashboard with labeled demo data.

Exit: core UI consistency and responsive tests pass.

### Phase 2 — Customer & Vehicle
- Customer CRUD.
- Vehicle CRUD.
- Plate lookup.
- Validation.
- Vehicle service history.

Exit: customer-to-vehicle relationship works.

### Phase 3 — Work Order
- Create WO.
- Estimate calculator.
- Approval workflow.
- Mechanic assignment.
- Kanban.
- Status history.

Exit: WO lifecycle works.

### Phase 4 — Inventory
- Sparepart CRUD.
- Service catalog.
- Stock movements.
- Minimum-stock alerts.
- Stock reservation and release rules.

Exit: inventory consistency tests pass.

### Phase 5 — Cashier & Receipt
- Select WO.
- Direct sparepart sale.
- Voucher.
- Payment.
- Change.
- Invoice.
- Printing.
- PDF and WhatsApp sharing.

Exit: complete payment lifecycle passes.

### Phase 6 — Reports & Bubble Sort
- Analytics.
- Ranking.
- Date filters.
- CSV.
- Sorting.
- Bubble Sort lab.

Exit: data and sorting results match expected values.

### Phase 7 — Settings & Final QA
- Workshop profile.
- Employee accounts.
- Preferences.
- Role security review.
- Full responsive test.
- Image crop inspection.
- Integration testing.
- Error handling review.

Exit: all critical acceptance tests pass.

---

# PART 14 — STRICT INSTRUCTIONS FOR THE AI DEVELOPER

1. Study the supplied PRD and image references before implementation.
2. Preserve Model A as the final visual direction.
3. Do not invent unnecessary pages or features.
4. Do not replace the original logo.
5. Do not generate random assets to replace supplied assets.
6. Do not crop images carelessly.
7. Do not stretch vehicle or sparepart images.
8. Do not use fake checkerboard backgrounds.
9. Do not use oversized illustrations where small icons are sufficient.
10. Do not use emojis as primary navigation icons.
11. Do not hardcode production transaction results.
12. Do not use disconnected dummy data across modules.
13. Do not bypass server-side validation.
14. Do not allow negative inventory.
15. Do not allow duplicate payments.
16. Do not silently swallow exceptions.
17. Do not show false success notifications.
18. Do not make critical controls decorative.
19. Do not expose admin-only functionality to cashiers.
20. Do not skip testing after modifying a feature.

For every phase:
- Explain what will be implemented.
- Identify the affected files/modules.
- Implement only the requested phase.
- Run relevant tests.
- Check responsive behavior.
- Inspect image presentation.
- Report completed work and known limitations.

Do not mark a phase as complete unless its acceptance criteria have been tested.

---

# FINAL PRODUCT EXPECTATION

SERVISIN should become a professional, reliable, and easy-to-use automotive workshop management application.

A user must be able to:

1. Log in according to their role.
2. Register a customer and vehicle.
3. Find an existing customer using a license plate.
4. Create and manage a Work Order.
5. Record customer approval.
6. Monitor repair progress.
7. Manage spareparts and stock.
8. Process payments accurately.
9. Generate and print receipts.
10. Share transaction summaries.
11. Monitor workshop revenue.
12. Analyze inventory and service performance.
13. Demonstrate Bubble Sort visually.
14. Manage workshop settings and employee access.

The final experience must balance a refined automotive visual identity with reliable business logic.

**SERVISIN — Kelola Bengkel Lebih Mudah, Cepat, dan Terstruktur.**
