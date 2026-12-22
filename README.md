# POS PT Sarana Group Roof

Aplikasi internal (single company) untuk penjualan atap: kasir, stok, pelanggan,
invoice, surat jalan, dan laporan. Dibangun dengan Next.js 16 (App Router),
PostgreSQL + Prisma 7, Better Auth, TanStack Query, dan shadcn/ui.

## Fitur

- Login email/password. Akun hanya dibuat oleh Admin (tidak ada registrasi publik).
- Role: **Admin** (semua menu), **Kasir** (transaksi, pelanggan, cetak invoice,
  lihat stok, diskon maks. 10%), **Gudang** (barang masuk, penyesuaian stok,
  surat jalan).
- Master produk atap: kode, nama, jenis atap, merek, ketebalan, warna, ukuran,
  satuan (lembar/meter/pcs), harga beli, harga jual, harga proyek, stok minimum.
- Pelanggan dengan tipe harga eceran/proyek.
- POS: cari produk, qty, panjang × lembar untuk satuan meter, diskon item &
  transaksi, PPN opsional, tunai/transfer, DP & pelunasan piutang.
- Stok berkurang otomatis saat transaksi dan kembali jika transaksi dibatalkan (Admin).
- Cetak invoice dan surat jalan (halaman print `/print/orders/[id]/...`).
- Laporan penjualan harian/bulanan, produk terlaris, laba kotor, stok menipis,
  piutang; export Excel (CSV) dan cetak PDF.
- Profil perusahaan: logo, alamat, kontak, NPWP, rekening bank, PPN.

## Menjalankan

```bash
bun install
bunx prisma generate
bunx prisma migrate deploy
bun prisma/seed.ts       # buat perusahaan, role, admin, 110 produk dari spreadsheet
bun dev
```

Seed admin default: `admin@saranagroup.co.id` / `Admin12345!` (ubah lewat env
`ADMIN_EMAIL` / `ADMIN_PASSWORD` sebelum seed, lalu ganti password dari menu
Pengguna).

## Struktur

```text
app/(public)/auth/signIn     Halaman login
app/(dashboard)/dashboard    POS, produk, pelanggan, pesanan, laporan, pengguna, perusahaan
app/(print)/print/orders     Invoice & surat jalan (print-ready)
app/api/                     HTTP boundary
services/                    products, customers, orders, clients, users, auth
prisma/schema.prisma         Model single-company
prisma/seed-products.json    Data produk awal dari spreadsheet
```

## Environment

Lihat `.env.example`: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`.

Catatan: produk hasil impor spreadsheet hanya memiliki harga untuk `RD-7-P`
(Rp 100.000). Harga, stok awal, dan stok minimum produk lain perlu dilengkapi
Admin di menu Produk. Data perusahaan (alamat, telepon, email, NPWP, rekening)
diisi di menu Perusahaan.
