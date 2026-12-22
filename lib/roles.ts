export const ROLE_ADMIN = "Admin";
export const ROLE_KASIR = "Kasir";
export const ROLE_GUDANG = "Gudang";
export const ROLE_NAMES = [ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG] as const;

export const ROLE_DEFAULTS = [
  {
    name: ROLE_ADMIN,
    description: "Akses penuh: pengguna, harga, diskon, laporan, pembatalan transaksi",
    permissions: ["*"],
  },
  {
    name: ROLE_KASIR,
    description: "Transaksi, pelanggan, cetak invoice, lihat stok",
    permissions: ["pos", "customers", "orders", "products.view"],
  },
  {
    name: ROLE_GUDANG,
    description: "Barang masuk, penyesuaian stok, surat jalan",
    permissions: ["products.view", "stock.adjust", "orders.view"],
  },
] as const;

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Kasir", roles: [ROLE_ADMIN, ROLE_KASIR] },
  {
    href: "/dashboard/products",
    label: "Produk",
    roles: [ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG],
  },
  {
    href: "/dashboard/customers",
    label: "Pelanggan",
    roles: [ROLE_ADMIN, ROLE_KASIR],
  },
  {
    href: "/dashboard/orders",
    label: "Pesanan",
    roles: [ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG],
  },
  { href: "/dashboard/reports", label: "Laporan", roles: [ROLE_ADMIN] },
  { href: "/dashboard/users", label: "Pengguna", roles: [ROLE_ADMIN] },
  { href: "/dashboard/company", label: "Perusahaan", roles: [ROLE_ADMIN] },
] as const;
