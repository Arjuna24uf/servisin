# Rancangan Database SERVISIN

Skema lengkap ada di `prisma/schema.prisma`. Migrasi ada di `prisma/migrations/`:

| Migrasi | Isi |
|---|---|
| `20261213055717_init` | semua tabel + CHECK constraint (stok ≥ 0, harga ≥ 0, qty > 0, diskon ≤ subtotal) yang ditulis manual di akhir file |
| `…_demo_flag` | kolom `WorkshopSetting.demoData` (penanda data demo) |

Perintah: `pnpm db:migrate` (terapkan migrasi), `pnpm db:seed` (isi data demo).
Seed menolak jalan bila database berisi data asli (bukan data demo).

## Diagram relasi (ERD)

```mermaid
erDiagram
  Customer ||--o{ Vehicle : memiliki
  Vehicle ||--o{ WorkOrder : diservis
  Vehicle ||--o{ ServiceReminder : diingatkan
  Mechanic |o--o{ WorkOrder : mengerjakan
  User ||--o{ WorkOrder : membuat
  WorkOrder ||--o{ WorkOrderItem : berisi
  WorkOrder ||--o{ WorkOrderStatusHistory : riwayat
  WorkOrder |o--o| Transaction : dibayar
  Transaction ||--o{ TransactionItem : berisi
  Transaction ||--o| Payment : pembayaran
  Voucher |o--o{ Transaction : diskon
  Customer |o--o{ Transaction : pembeli
  User ||--o{ Transaction : kasir
  Sparepart ||--o{ InventoryMovement : pergerakan
  Sparepart |o--o{ WorkOrderItem : dipakai
  Service |o--o{ WorkOrderItem : dipakai
  User ||--o{ AuditLog : aksi
```

## Tabel

| Tabel | Isi | Catatan penting |
|---|---|---|
| User | akun karyawan | `role` ADMIN/KASIR; `passwordHash` (bcrypt, password asli tidak pernah disimpan); `isActive`; `lastLoginAt` |
| WorkshopSetting | profil bengkel | satu baris (id = 1); target omzet harian; `demoData` = isi dari seed demo |
| Customer | pelanggan | `phone` unik |
| Vehicle | kendaraan | `plateNumber` untuk tampilan, `plateKey` (tanpa spasi, kapital) unik untuk pencarian; `vin` unik |
| Mechanic | mekanik | tidak perlu akun login |
| Sparepart | barang gudang | `code` SPR-000 unik; harga beli & jual Int |
| Service | katalog jasa | `code` JSA-000 unik |
| InventoryMovement | setiap perubahan stok | jumlah +/−, `stockAfter`, referensi dokumen, pengguna |
| WorkOrder | surat perintah kerja | `workStatus` & `paymentStatus` terpisah; `approvalStatus` ACC pelanggan |
| WorkOrderItem | jasa/sparepart di WO | snapshot nama & harga |
| WorkOrderStatusHistory | riwayat status WO | dari → ke, siapa, kapan |
| Voucher | kode diskon | nominal atau persen, batas diskon, masa berlaku |
| Transaction | nota / invoice | `invoiceNumber` unik; `workOrderId` unik (satu WO satu nota) |
| TransactionItem | baris nota | snapshot nama & harga |
| Payment | pembayaran | `transactionId` unik (cegah bayar dobel) |
| ServiceReminder | pengingat servis berikutnya | hanya dibuat dari servis yang tercatat |
| AuditLog | jejak aksi penting | tanpa data sensitif |

## Aturan integritas

1. **Uang**: semua kolom uang `Int` Rupiah. Diskon persen dibulatkan ke bawah
   (`Math.floor`) agar total tidak pernah lebih kecil dari seharusnya.
2. **Stok tidak negatif**: pengurangan stok memakai update bersyarat di dalam
   transaksi (`WHERE stock >= qty`). Migrasi pertama menambah
   `CHECK ("stock" >= 0)` sebagai pengaman terakhir.
3. **Kanban "Lunas"**: WO tampil di kolom Lunas hanya bila
   `workStatus = SELESAI` **dan** `paymentStatus = LUNAS`.
4. **Transisi status yang sah**: ANTRE → TUNGGU_ACC → DIKERJAKAN → SELESAI, dan
   DIBATALKAN dari status mana pun sebelum SELESAI (wajib alasan). Transisi lain
   ditolak dengan `TransisiStatusTidakSahError`.
5. **Harga historis**: item WO & nota menyimpan nama dan harga saat itu.

## Kebijakan stok (Versi Tugas)

Stok dikurangi **saat pembayaran** (satu titik, mudah diaudit). Saat WO dibuat,
stok hanya **dicek** cukup atau tidak. Reservasi stok saat WO disetujui masuk
Versi Lanjutan.
