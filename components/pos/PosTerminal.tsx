"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Minus, Plus, Search, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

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
import { Textarea } from "@/components/ui/textarea";
import { useGetClient } from "@/hooks/clients/useClients";
import { useGetCustomers } from "@/hooks/customers/useCustomers";
import {
  type OrderRecord,
  useCreateOrder,
} from "@/hooks/orders/useOrders";
import {
  type ProductRecord,
  useGetProducts,
} from "@/hooks/products/useProducts";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import { formatRupiah, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { ROLE_ADMIN } from "@/lib/roles";
import { useSession } from "@/services/auth/authClients";

type CartLine = {
  productId: string;
  qty: number;
  lengthM: number;
  discount: number;
};

export default function PosTerminal() {
  const { data: session } = useSession();
  const { data: me } = useGetUserByIdBetterAuth(session?.user?.id ?? "");
  const { data: products = [], isLoading: productsLoading } = useGetProducts();
  const { data: customers = [] } = useGetCustomers();
  const { data: company } = useGetClient();
  const createOrder = useCreateOrder();

  const [cart, setCart] = useState<CartLine[]>([]);
  const [query, setQuery] = useState("");
  const [roofType, setRoofType] = useState("Semua");
  const [customerId, setCustomerId] = useState("none");
  const [note, setNote] = useState("");
  const [orderDiscountInput, setOrderDiscountInput] = useState("0");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">(
    "cash",
  );
  const [paidInput, setPaidInput] = useState("");
  const [result, setResult] = useState<OrderRecord | null>(null);

  const activeProducts = useMemo(
    () => products.filter((product) => product.isActive),
    [products],
  );
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const customer = customers.find((item) => item.id === customerId) ?? null;
  const roleName = me?.role?.name ?? "";

  const roofTypes = useMemo(
    () => [
      "Semua",
      ...new Set(
        activeProducts
          .map((product) => product.roofType?.trim())
          .filter((value): value is string => Boolean(value)),
      ),
    ],
    [activeProducts],
  );

  const visibleProducts = useMemo(() => {
    const text = query.trim().toLowerCase();
    return activeProducts.filter((product) => {
      const matchesType = roofType === "Semua" || product.roofType === roofType;
      const matchesQuery =
        !text ||
        product.name.toLowerCase().includes(text) ||
        product.code.toLowerCase().includes(text) ||
        (product.brand ?? "").toLowerCase().includes(text);
      return matchesType && matchesQuery;
    });
  }, [activeProducts, query, roofType]);

  const unitPriceFor = (product: ProductRecord) =>
    customer?.priceType === "proyek" && product.projectPrice > 0
      ? product.projectPrice
      : product.price;

  const lines = cart
    .map((line) => {
      const product = productById.get(line.productId);
      if (!product) return null;
      const unitPrice = unitPriceFor(product);
      const lengthM = product.unit === "meter" ? line.lengthM : null;
      const base = Math.round(unitPrice * line.qty * (lengthM ?? 1));
      const lineTotal = Math.max(0, base - line.discount);
      return { line, product, unitPrice, lengthM, base, lineTotal };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const grossTotal = lines.reduce((sum, entry) => sum + entry.base, 0);
  const itemDiscount = lines.reduce((sum, entry) => sum + entry.line.discount, 0);
  const subtotal = lines.reduce((sum, entry) => sum + entry.lineTotal, 0);
  const orderDiscount = Math.max(
    0,
    Math.min(subtotal, Math.trunc(Number(orderDiscountInput) || 0)),
  );
  const net = subtotal - orderDiscount;
  const taxPercent = company?.taxPercent ?? 11;
  const tax =
    company?.taxEnabled && net > 0 ? Math.round((net * taxPercent) / 100) : 0;
  const total = net + tax;
  const itemCount = lines.reduce((sum, entry) => sum + entry.line.qty, 0);
  const writtenDiscount = itemDiscount + orderDiscount;
  const discountLimit = Math.floor(grossTotal * 0.1);

  const changeQty = (productId: string, delta: number) => {
    const product = productById.get(productId);
    if (!product) return;
    setCart((current) =>
      current.map((line) => {
        if (line.productId !== productId) return line;
        const next = Math.min(product.stock, Math.max(1, line.qty + delta));
        return { ...line, qty: next };
      }),
    );
  };

  const updateLine = (productId: string, patch: Partial<CartLine>) => {
    setCart((current) =>
      current.map((line) =>
        line.productId === productId ? { ...line, ...patch } : line,
      ),
    );
  };

  const addProduct = (product: ProductRecord) => {
    if (product.stock <= 0) {
      toast.error(`Stok ${product.name} habis.`);
      return;
    }
    const existing = cart.find((line) => line.productId === product.id);
    if (existing) {
      if (existing.qty >= product.stock) {
        toast.error(`Jumlah melebihi stok (${product.stock}).`);
        return;
      }
      setCart((current) =>
        current.map((line) =>
          line.productId === product.id
            ? { ...line, qty: line.qty + 1 }
            : line,
        ),
      );
      return;
    }
    setCart((current) => [
      ...current,
      {
        productId: product.id,
        qty: 1,
        lengthM: product.unit === "meter" ? 1 : 0,
        discount: 0,
      },
    ]);
  };

  const removeLine = (productId: string) => {
    setCart((current) => current.filter((line) => line.productId !== productId));
  };

  const resetTransaction = () => {
    setCart([]);
    setCustomerId("none");
    setNote("");
    setOrderDiscountInput("0");
    setPaidInput("");
  };

  const openPayment = () => {
    if (lines.length === 0) {
      toast.error("Pilih minimal satu produk.");
      return;
    }
    if (lines.some((entry) => entry.unitPrice <= 0)) {
      toast.error("Ada produk yang belum punya harga jual.");
      return;
    }
    setPaidInput(String(total));
    setPaymentMethod("cash");
    setPaymentOpen(true);
  };

  const submitOrder = async () => {
    const paid = Math.max(0, Math.trunc(Number(paidInput) || 0));
    try {
      const order = await createOrder.mutateAsync({
        customerId: customerId === "none" ? null : customerId,
        note: note.trim() || null,
        paymentMethod,
        paidAmount: paid,
        discount: orderDiscount,
        items: cart.map((line) => ({
          productId: line.productId,
          qty: line.qty,
          lengthM: line.lengthM || null,
          discount: line.discount || 0,
        })),
      });
      setPaymentOpen(false);
      resetTransaction();
      setResult(order);
      toast.success(`Transaksi ${order.invoiceNumber} tersimpan.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menyimpan transaksi.",
      );
    }
  };

  const paidValue = Math.max(0, Math.trunc(Number(paidInput) || 0));
  const changePreview =
    paymentMethod === "cash" ? Math.max(0, paidValue - total) : 0;

  return (
    <div className="space-y-4 text-[#16181D]">
      <header className="flex flex-wrap items-center gap-3 rounded-[16px] border border-[#E3E5E9] bg-white p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={company?.logoUrl || "/logo-sgr.png"}
          alt="PT Sarana Group Roof"
          className="h-11 w-auto"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold tracking-[0.6px] text-[#1D4ED8]">
            KASIR
          </p>
          <p className="truncate text-[17px] font-extrabold tracking-[-0.3px]">
            {company?.name ?? "PT Sarana Group Roof"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold">{me?.name ?? session?.user?.name}</p>
          <p className="text-[10px] font-semibold text-[#5D6370]">
            {roleName || "Pengguna"}
          </p>
        </div>
      </header>

      <main className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0">
          <div className="flex items-center gap-2 rounded-[10px] border border-[#E3E5E9] bg-white px-3 py-2.5">
            <Search className="h-4 w-4 text-[#7C8290]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, kode, atau merek produk..."
              className="w-full bg-transparent text-[13px] font-medium outline-none placeholder:text-[#7C8290]"
            />
          </div>

          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {roofTypes.map((entry) => (
              <button
                key={entry}
                type="button"
                onClick={() => setRoofType(entry)}
                className={`shrink-0 rounded-[7px] px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  roofType === entry
                    ? "bg-[#1D4ED8] text-white"
                    : "border border-[#E3E5E9] bg-white text-[#5D6370] hover:bg-[#F5F6F8]"
                }`}
              >
                {entry}
              </button>
            ))}
          </div>

          {visibleProducts.length === 0 ? (
            <div className="mt-10 rounded-[16px] border border-dashed border-[#E3E5E9] bg-white p-8 text-center">
              <p className="text-[13px] font-semibold text-[#5D6370]">
                {productsLoading
                  ? "Memuat produk..."
                  : "Tidak ada produk aktif yang cocok."}
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => {
                const inCart = cart.find((line) => line.productId === product.id);
                const empty = product.stock <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addProduct(product)}
                    disabled={empty}
                    className="flex flex-col rounded-[14px] border border-[#E3E5E9] bg-white p-3 text-left transition-shadow hover:shadow-[0_8px_24px_#16181D12] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-[#7C8290]">
                        {product.code}
                      </span>
                      {inCart ? (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#1D4ED8] px-1 text-[10px] font-extrabold text-white">
                          {inCart.qty}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 line-clamp-2 min-h-[34px] text-[12.5px] font-bold">
                      {product.name}
                    </span>
                    <span className="mt-0.5 text-[10.5px] font-medium text-[#5D6370]">
                      {[product.roofType, product.size, product.color]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                    <span className="mt-2 flex items-center justify-between">
                      <span className="text-[12.5px] font-extrabold text-[#1D4ED8]">
                        {formatRupiah(unitPriceFor(product))}
                        <span className="text-[10px] font-semibold text-[#7C8290]">
                          /{product.unit}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          empty
                            ? "text-[#C81E28]"
                            : product.stock <= product.minStock
                              ? "text-[#B45309]"
                              : "text-[#15803D]"
                        }`}
                      >
                        stok {product.stock}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside className="min-w-0">
          <div className="space-y-3 rounded-[16px] border border-[#E3E5E9] bg-white p-4 lg:sticky lg:top-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-extrabold">Transaksi</h2>
              <span className="rounded-full bg-[#EEF3FD] px-2.5 py-1 text-[10px] font-extrabold text-[#1D4ED8]">
                {itemCount} barang
              </span>
            </div>

            <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
              {lines.length === 0 ? (
                <p className="flex items-center gap-2 rounded-[10px] bg-[#F5F6F8] p-3 text-[12px] font-medium text-[#5D6370]">
                  <ShoppingCart className="h-4 w-4" />
                  Pilih produk untuk mulai transaksi.
                </p>
              ) : (
                lines.map(({ line, product, unitPrice, lineTotal }) => (
                  <div
                    key={product.id}
                    className="rounded-[10px] bg-[#F5F6F8] p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-bold">
                          {product.name}
                        </p>
                        <p className="text-[10px] font-semibold text-[#5D6370]">
                          {formatRupiah(unitPrice)}/{product.unit} · stok{" "}
                          {product.stock}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(product.id)}
                        className="text-[10px] font-bold text-[#C81E28]"
                      >
                        Hapus
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Kurangi jumlah"
                          onClick={() => changeQty(product.id, -1)}
                          className="grid h-6 w-6 place-items-center rounded-full border border-[#D9DBE0] bg-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-[11px] font-bold">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          aria-label="Tambah jumlah"
                          onClick={() => changeQty(product.id, 1)}
                          className="grid h-6 w-6 place-items-center rounded-full bg-[#1D4ED8] text-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </span>
                      {product.unit === "meter" ? (
                        <label className="flex items-center gap-1 text-[10px] font-semibold text-[#5D6370]">
                          Panjang
                          <Input
                            type="number"
                            min={0.01}
                            step={0.01}
                            value={line.lengthM}
                            onChange={(event) =>
                              updateLine(product.id, {
                                lengthM: Math.max(
                                  0,
                                  Number(event.target.value) || 0,
                                ),
                              })
                            }
                            className="h-7 w-16 text-[11px]"
                          />
                          m
                        </label>
                      ) : null}
                      <label className="flex items-center gap-1 text-[10px] font-semibold text-[#5D6370]">
                        Diskon
                        <Input
                          type="number"
                          min={0}
                          value={line.discount}
                          onChange={(event) =>
                            updateLine(product.id, {
                              discount: Math.max(
                                0,
                                Math.trunc(Number(event.target.value) || 0),
                              ),
                            })
                          }
                          className="h-7 w-20 text-[11px]"
                        />
                      </label>
                    </div>
                    <p className="mt-1 text-right text-[11px] font-extrabold text-[#1D4ED8]">
                      {formatRupiah(lineTotal)}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px]">Pelanggan</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger className="h-9 w-full text-[12px]">
                  <SelectValue placeholder="Pelanggan umum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Pelanggan umum (eceran)</SelectItem>
                  {customers
                    .filter((item) => item.isActive)
                    .map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} · {item.priceType}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="order-discount" className="text-[11px]">
                Diskon transaksi (Rp)
              </Label>
              <Input
                id="order-discount"
                type="number"
                min={0}
                value={orderDiscountInput}
                onChange={(event) => setOrderDiscountInput(event.target.value)}
                className="h-9 text-[12px]"
              />
              {roleName && roleName !== ROLE_ADMIN ? (
                <p className="text-[10px] font-medium text-[#B45309]">
                  Batas diskon role {roleName}: maks. 10% (
                  {formatRupiah(discountLimit)})
                </p>
              ) : null}
            </div>

            <Textarea
              value={note}
              maxLength={500}
              rows={2}
              placeholder="Catatan transaksi / alamat kirim (opsional)"
              onChange={(event) => setNote(event.target.value)}
              className="text-[12px]"
            />

            <div className="space-y-1 border-t border-[#EFF0F3] pt-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#5D6370]">Subtotal</span>
                <span className="font-bold">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D6370]">Diskon transaksi</span>
                <span className="font-bold">-{formatRupiah(orderDiscount)}</span>
              </div>
              {company?.taxEnabled ? (
                <div className="flex justify-between">
                  <span className="text-[#5D6370]">PPN {taxPercent}%</span>
                  <span className="font-bold">{formatRupiah(tax)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-[15px]">
                <span className="font-extrabold">TOTAL</span>
                <span className="font-extrabold text-[#1D4ED8]">
                  {formatRupiah(total)}
                </span>
              </div>
              {roleName && roleName !== ROLE_ADMIN && writtenDiscount > 0 ? (
                <p className="text-[10px] font-medium text-[#B45309]">
                  Total diskon tertulis {formatRupiah(writtenDiscount)}
                </p>
              ) : null}
            </div>

            <Button
              type="button"
              onClick={openPayment}
              disabled={lines.length === 0}
              className="h-11 w-full bg-[#1D4ED8] text-[13px] font-bold text-white hover:bg-[#1740b0]"
            >
              Bayar
            </Button>
          </div>
        </aside>
      </main>

      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pembayaran</DialogTitle>
            <DialogDescription>
              Total tagihan {formatRupiah(total)}. Isi nominal yang diterima
              untuk tunai, atau lebih kecil dari total untuk DP.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["cash", "transfer"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-[10px] border p-3 text-left text-[12px] font-bold ${
                    paymentMethod === method
                      ? "border-[#1D4ED8] bg-[#EEF3FD] text-[#1D4ED8]"
                      : "border-[#E3E5E9] bg-white"
                  }`}
                >
                  {method === "cash" ? "Tunai" : "Transfer"}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paid-amount">Nominal diterima (Rp)</Label>
              <Input
                id="paid-amount"
                type="number"
                min={0}
                value={paidInput}
                onChange={(event) => setPaidInput(event.target.value)}
              />
              <p className="text-[11px] font-medium text-[#5D6370]">
                {paidValue < total
                  ? `Kurang bayar / DP: ${formatRupiah(total - paidValue)}`
                  : paymentMethod === "cash" && changePreview > 0
                    ? `Kembalian: ${formatRupiah(changePreview)}`
                    : "Lunas"}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaymentOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => void submitOrder()}
              disabled={createOrder.isPending}
            >
              {createOrder.isPending ? "Menyimpan..." : "Simpan transaksi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(result)}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transaksi tersimpan</DialogTitle>
            <DialogDescription>
              {result?.invoiceNumber} · {result?.customerName ?? "Pelanggan umum"}
            </DialogDescription>
          </DialogHeader>
          {result ? (
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span>Total</span>
                <span className="font-extrabold">{formatRupiah(result.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dibayar</span>
                <span className="font-bold">{formatRupiah(result.paidAmount)}</span>
              </div>
              {result.changeAmount > 0 ? (
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span className="font-bold">
                    {formatRupiah(result.changeAmount)}
                  </span>
                </div>
              ) : null}
              {result.total - result.paidAmount > 0 ? (
                <div className="flex justify-between text-[#C81E28]">
                  <span>Sisa piutang</span>
                  <span className="font-bold">
                    {formatRupiah(result.total - result.paidAmount)}
                  </span>
                </div>
              ) : null}
              <p className="text-[11px] font-semibold text-[#5D6370]">
                Status: {PAYMENT_STATUS_LABEL[result.paymentStatus] ?? result.paymentStatus}
              </p>
            </div>
          ) : null}
          <DialogFooter className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link
                href={`/print/orders/${result?.id}/invoice`}
                target="_blank"
              >
                Cetak Invoice
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link
                href={`/print/orders/${result?.id}/delivery-note`}
                target="_blank"
              >
                Surat Jalan
              </Link>
            </Button>
            <Button type="button" onClick={() => setResult(null)}>
              Transaksi Baru
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
