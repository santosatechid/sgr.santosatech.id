"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Printer, ReceiptText } from "lucide-react";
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
  type OrderRecord,
  useCancelOrder,
  useGetOrders,
  usePayOrder,
} from "@/hooks/orders/useOrders";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import {
  formatDateTime,
  formatRupiah,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import { ROLE_ADMIN, ROLE_GUDANG, ROLE_KASIR } from "@/lib/roles";
import { useSession } from "@/services/auth/authClients";

function OrdersContent() {
  const { data: session } = useSession();
  const { data: me } = useGetUserByIdBetterAuth(session?.user?.id ?? "");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const { data: orders = [], isLoading } = useGetOrders(status, paymentStatus);
  const cancelOrder = useCancelOrder();
  const payOrder = usePayOrder();

  const roleName = me?.role?.name ?? "";
  const canPay = roleName === ROLE_ADMIN || roleName === ROLE_KASIR;
  const canCancel = roleName === ROLE_ADMIN;

  const [payTarget, setPayTarget] = useState<OrderRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "transfer">("cash");

  const dueFor = (order: OrderRecord) => Math.max(0, order.total - order.paidAmount);
  const totalDue = useMemo(
    () =>
      orders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + dueFor(order), 0),
    [orders],
  );

  const handleCancel = async (order: OrderRecord) => {
    if (
      !window.confirm(
        `Batalkan transaksi ${order.invoiceNumber}? Stok akan dikembalikan.`,
      )
    ) {
      return;
    }
    try {
      await cancelOrder.mutateAsync(order.id);
      toast.success("Transaksi dibatalkan, stok dikembalikan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membatalkan.");
    }
  };

  const openPay = (order: OrderRecord) => {
    setPayTarget(order);
    setPayAmount(String(dueFor(order)));
    setPayMethod(order.paymentMethod === "transfer" ? "transfer" : "cash");
  };

  const submitPay = async () => {
    if (!payTarget) return;
    try {
      await payOrder.mutateAsync({
        id: payTarget.id,
        amount: Math.trunc(Number(payAmount) || 0),
        paymentMethod: payMethod,
      });
      toast.success("Pembayaran pelunasan dicatat.");
      setPayTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mencatat pelunasan.");
    }
  };

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Transaksi</h1>
          <p className="text-[12.5px] font-medium text-[#5D6370]">
            Riwayat penjualan, piutang, invoice, dan surat jalan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="completed">Selesai</SelectItem>
              <SelectItem value="cancelled">Dibatalkan</SelectItem>
            </SelectContent>
          </Select>
          <Select value={paymentStatus} onValueChange={setPaymentStatus}>
            <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua pembayaran</SelectItem>
              <SelectItem value="paid">Lunas</SelectItem>
              <SelectItem value="partial">DP / Sebagian</SelectItem>
              <SelectItem value="unpaid">Belum bayar</SelectItem>
            </SelectContent>
          </Select>
          {canPay ? (
            <Button asChild className="h-9">
              <Link href="/dashboard">Transaksi Baru</Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-[12px] border border-[#E3E5E9] bg-white px-4 py-3 text-[12px]">
        <ReceiptText className="h-4 w-4 text-[#1D4ED8]" />
        <span className="text-[#5D6370]">Total piutang tampil:</span>
        <span className="font-extrabold">{formatRupiah(totalDue)}</span>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-[#E3E5E9] bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Pelanggan</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Dibayar</TableHead>
              <TableHead className="text-right">Sisa</TableHead>
              <TableHead>Pembayaran</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-[#5D6370]">
                  Belum ada transaksi.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="font-mono text-[11px] font-bold">{order.invoiceNumber}</p>
                    <p className="text-[10px] text-[#5D6370]">{formatDateTime(order.createdAt)}</p>
                  </TableCell>
                  <TableCell className="text-[11.5px] font-semibold">
                    {order.customerName || "Pelanggan umum"}
                    {order.customer?.priceType === "proyek" ? (
                      <span className="block text-[10px] font-medium text-[#1D4ED8]">Proyek</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right text-[11.5px] font-bold">
                    {formatRupiah(order.total)}
                    <span className="block text-[10px] font-medium text-[#5D6370]">
                      {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-[11.5px]">
                    {formatRupiah(order.paidAmount)}
                  </TableCell>
                  <TableCell className="text-right text-[11.5px] font-bold">
                    {dueFor(order) > 0 ? (
                      <span className="text-[#C81E28]">{formatRupiah(dueFor(order))}</span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={order.paymentStatus === "paid" ? "default" : "secondary"}>
                      {PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={order.status === "cancelled" ? "destructive" : "outline"}>
                      {order.status === "cancelled" ? "Dibatalkan" : "Selesai"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/print/orders/${order.id}/invoice`} target="_blank">
                          <FileText className="h-3.5 w-3.5" />
                          Invoice
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/print/orders/${order.id}/delivery-note`} target="_blank">
                          <Printer className="h-3.5 w-3.5" />
                          Surat Jalan
                        </Link>
                      </Button>
                      {canPay && order.status === "completed" && dueFor(order) > 0 ? (
                        <Button type="button" size="sm" onClick={() => openPay(order)}>
                          Pelunasan
                        </Button>
                      ) : null}
                      {canCancel && order.status === "completed" ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => void handleCancel(order)}
                          disabled={cancelOrder.isPending}
                        >
                          Batalkan
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={Boolean(payTarget)} onOpenChange={(open) => { if (!open) setPayTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pelunasan Piutang</DialogTitle>
            <DialogDescription>
              {payTarget?.invoiceNumber} · sisa {formatRupiah(payTarget ? dueFor(payTarget) : 0)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">Nominal diterima</Label>
              <Input
                id="pay-amount"
                type="number"
                min={1}
                value={payAmount}
                onChange={(event) => setPayAmount(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Metode</Label>
              <Select value={payMethod} onValueChange={(value) => setPayMethod(value as "cash" | "transfer")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Tunai</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Batal</Button>
            <Button type="button" onClick={() => void submitPay()} disabled={payOrder.isPending}>
              {payOrder.isPending ? "Menyimpan..." : "Simpan pelunasan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG]}>
      <OrdersContent />
    </RoleGate>
  );
}
