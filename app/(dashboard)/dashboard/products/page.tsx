"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, Warehouse } from "lucide-react";
import { toast } from "sonner";

import Loading from "@/components/common/loading";
import RoleGate from "@/components/common/roleGate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type ProductInput,
  type ProductRecord,
  useAdjustStock,
  useCreateProduct,
  useDeleteProduct,
  useGetProducts,
  useUpdateProduct,
} from "@/hooks/products/useProducts";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import { formatRupiah } from "@/lib/format";
import { ROLE_ADMIN, ROLE_GUDANG, ROLE_KASIR } from "@/lib/roles";
import { useSession } from "@/services/auth/authClients";

type FormState = {
  id?: string;
  code: string;
  name: string;
  roofType: string;
  brand: string;
  thickness: string;
  color: string;
  size: string;
  unit: string;
  purchasePrice: string;
  price: string;
  projectPrice: string;
  stock: string;
  minStock: string;
  isActive: boolean;
};

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  roofType: "",
  brand: "",
  thickness: "",
  color: "",
  size: "",
  unit: "lembar",
  purchasePrice: "0",
  price: "0",
  projectPrice: "0",
  stock: "0",
  minStock: "0",
  isActive: true,
};

function toForm(product: ProductRecord): FormState {
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    roofType: product.roofType ?? "",
    brand: product.brand ?? "",
    thickness: product.thickness ?? "",
    color: product.color ?? "",
    size: product.size ?? "",
    unit: product.unit,
    purchasePrice: String(product.purchasePrice),
    price: String(product.price),
    projectPrice: String(product.projectPrice),
    stock: String(product.stock),
    minStock: String(product.minStock),
    isActive: product.isActive,
  };
}

function ProductsContent() {
  const { data: session } = useSession();
  const { data: me } = useGetUserByIdBetterAuth(session?.user?.id ?? "");
  const { data: products = [], isLoading } = useGetProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const adjustStock = useAdjustStock();

  const roleName = me?.role?.name ?? "";
  const isAdmin = roleName === ROLE_ADMIN;
  const canAdjustStock = roleName === ROLE_ADMIN || roleName === ROLE_GUDANG;
  const canDelete = isAdmin;

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [stockTarget, setStockTarget] = useState<ProductRecord | null>(null);
  const [stockMode, setStockMode] = useState<"in" | "out" | "set">("in");
  const [stockAmount, setStockAmount] = useState("");

  const types = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) => product.roofType?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesType =
        typeFilter === "all" || product.roofType === typeFilter;
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.code.toLowerCase().includes(query) ||
        (product.brand ?? "").toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });
  }, [products, search, typeFilter]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (product: ProductRecord) => {
    setForm(toForm(product));
    setFormOpen(true);
  };

  const updateForm = (patch: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: ProductInput = {
      id: form.id,
      code: form.code.trim(),
      name: form.name.trim(),
      roofType: form.roofType.trim() || null,
      brand: form.brand.trim() || null,
      thickness: form.thickness.trim() || null,
      color: form.color.trim() || null,
      size: form.size.trim() || null,
      unit: form.unit,
      purchasePrice: Math.trunc(Number(form.purchasePrice) || 0),
      price: Math.trunc(Number(form.price) || 0),
      projectPrice: Math.trunc(Number(form.projectPrice) || 0),
      stock: Math.trunc(Number(form.stock) || 0),
      minStock: Math.trunc(Number(form.minStock) || 0),
      isActive: form.isActive,
    };
    try {
      if (form.id) {
        await updateProduct.mutateAsync(payload);
        toast.success("Produk diperbarui.");
      } else {
        await createProduct.mutateAsync(payload);
        toast.success("Produk ditambahkan.");
      }
      setFormOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan produk.");
    }
  };

  const submitStock = async () => {
    if (!stockTarget) return;
    try {
      await adjustStock.mutateAsync({
        id: stockTarget.id,
        mode: stockMode,
        amount: Math.trunc(Number(stockAmount) || 0),
      });
      toast.success("Stok diperbarui.");
      setStockTarget(null);
      setStockAmount("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengubah stok.");
    }
  };

  const handleDelete = async (product: ProductRecord) => {
    if (!window.confirm(`Hapus produk ${product.name}?`)) return;
    try {
      await deleteProduct.mutateAsync(product.id);
      toast.success("Produk dihapus.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus produk.");
    }
  };

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Produk & Stok</h1>
          <p className="text-[12.5px] font-medium text-[#5D6370]">
            Master produk atap, harga, dan stok.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari produk..."
            className="h-9 w-56"
          />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="Semua jenis" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua jenis</SelectItem>
              {types.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isAdmin ? (
            <Button type="button" onClick={openCreate} className="h-9">
              <Plus className="mr-1.5 h-4 w-4" />
              Tambah Produk
            </Button>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-[#E3E5E9] bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Produk</TableHead>
              <TableHead>Satuan</TableHead>
              <TableHead className="text-right">Harga Beli</TableHead>
              <TableHead className="text-right">Harga Jual</TableHead>
              <TableHead className="text-right">Stok</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-[#5D6370]">
                  Belum ada produk yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-mono text-[11px]">{product.code}</TableCell>
                  <TableCell>
                    <p className="text-[12px] font-bold">{product.name}</p>
                    <p className="text-[10.5px] text-[#5D6370]">
                      {[product.roofType, product.brand, product.thickness, product.color, product.size]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                  </TableCell>
                  <TableCell className="text-[11.5px]">{product.unit}</TableCell>
                  <TableCell className="text-right text-[11.5px]">
                    {formatRupiah(product.purchasePrice)}
                  </TableCell>
                  <TableCell className="text-right text-[11.5px] font-bold">
                    {formatRupiah(product.price)}
                    {product.projectPrice > 0 ? (
                      <span className="block text-[10px] font-medium text-[#5D6370]">
                        proyek {formatRupiah(product.projectPrice)}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right text-[11.5px] font-bold">
                    <span
                      className={
                        product.stock <= product.minStock
                          ? "text-[#C81E28]"
                          : "text-[#15803D]"
                      }
                    >
                      {product.stock}
                    </span>
                    <span className="block text-[10px] font-medium text-[#7C8290]">
                      min {product.minStock}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.isActive ? "default" : "secondary"}>
                      {product.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {canAdjustStock ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setStockTarget(product);
                            setStockMode("in");
                            setStockAmount("");
                          }}
                        >
                          <Warehouse className="h-3.5 w-3.5" />
                          Stok
                        </Button>
                      ) : null}
                      {isAdmin ? (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(product)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void handleDelete(product)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit Produk" : "Tambah Produk"}</DialogTitle>
            <DialogDescription>Lengkapi data produk atap dan stok.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-code">Kode produk</Label>
                <Input id="p-code" value={form.code} onChange={(e) => updateForm({ code: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Nama produk</Label>
                <Input id="p-name" value={form.name} onChange={(e) => updateForm({ name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-roof">Jenis atap</Label>
                <Input id="p-roof" value={form.roofType} onChange={(e) => updateForm({ roofType: e.target.value })} placeholder="Atap SR / Spandek" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-brand">Merek</Label>
                <Input id="p-brand" value={form.brand} onChange={(e) => updateForm({ brand: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-thick">Ketebalan</Label>
                <Input id="p-thick" value={form.thickness} onChange={(e) => updateForm({ thickness: e.target.value })} placeholder="0.4 mm" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-color">Warna</Label>
                <Input id="p-color" value={form.color} onChange={(e) => updateForm({ color: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-size">Ukuran</Label>
                <Input id="p-size" value={form.size} onChange={(e) => updateForm({ size: e.target.value })} placeholder="7 meter / 120 cm" />
              </div>
              <div className="space-y-1.5">
                <Label>Satuan</Label>
                <Select value={form.unit} onValueChange={(value) => updateForm({ unit: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lembar">Lembar</SelectItem>
                    <SelectItem value="meter">Meter</SelectItem>
                    <SelectItem value="pcs">Pcs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-buy">Harga beli</Label>
                <Input id="p-buy" type="number" min={0} value={form.purchasePrice} onChange={(e) => updateForm({ purchasePrice: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-sell">Harga jual</Label>
                <Input id="p-sell" type="number" min={0} value={form.price} onChange={(e) => updateForm({ price: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-project">Harga proyek (opsional)</Label>
                <Input id="p-project" type="number" min={0} value={form.projectPrice} onChange={(e) => updateForm({ projectPrice: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">Stok</Label>
                <Input id="p-stock" type="number" min={0} value={form.stock} onChange={(e) => updateForm({ stock: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-min">Stok minimum</Label>
                <Input id="p-min" type="number" min={0} value={form.minStock} onChange={(e) => updateForm({ minStock: e.target.value })} />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={form.isActive} onChange={(e) => updateForm({ isActive: e.target.checked })} className="h-4 w-4 accent-[#1D4ED8]" />
                Produk aktif
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
              <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending}>
                {createProduct.isPending || updateProduct.isPending ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(stockTarget)} onOpenChange={(open) => { if (!open) setStockTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sesuaikan Stok</DialogTitle>
            <DialogDescription>
              {stockTarget?.name} · stok saat ini {stockTarget?.stock} {stockTarget?.unit}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <Select value={stockMode} onValueChange={(value) => setStockMode(value as "in" | "out" | "set")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Barang masuk (+)</SelectItem>
                  <SelectItem value="out">Barang keluar (-)</SelectItem>
                  <SelectItem value="set">Set stok absolut</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stock-amount">Jumlah ({stockTarget?.unit})</Label>
              <Input id="stock-amount" type="number" min={1} value={stockAmount} onChange={(e) => setStockAmount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStockTarget(null)}>Batal</Button>
            <Button type="button" onClick={() => void submitStock()} disabled={adjustStock.isPending || !stockAmount}>
              {adjustStock.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG]}>
      <ProductsContent />
    </RoleGate>
  );
}
