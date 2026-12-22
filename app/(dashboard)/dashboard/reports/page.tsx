"use client";

import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
} from "recharts";

import Loading from "@/components/common/loading";
import RoleGate from "@/components/common/roleGate";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetReport } from "@/hooks/orders/useOrders";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { ROLE_ADMIN } from "@/lib/roles";

const REVENUE_CONFIG = {
  revenue: { label: "Omzet", color: "#1D4ED8" },
} satisfies ChartConfig;

function dayString(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function csvEscape(value: string | number | null | undefined) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function ReportsContent() {
  const now = new Date();
  const [from, setFrom] = useState(
    dayString(new Date(now.getFullYear(), now.getMonth(), 1)),
  );
  const [to, setTo] = useState(dayString(now));
  const { data: report, isLoading, error } = useGetReport(from, to);

  const printStyle = useMemo(
    () => (
      <style>{`@media print { nav, .no-print { display: none !important; } body { padding-bottom: 0 !important; } }`}</style>
    ),
    [],
  );

  const exportCsv = () => {
    if (!report) return;
    const rows: (string | number | null | undefined)[][] = [
      ["Laporan Penjualan PT Sarana Group Roof"],
      ["Periode", `${report.from} s/d ${report.to}`],
      [],
      ["Omzet", report.totals.revenue],
      ["Jumlah transaksi", report.totals.orders],
      ["Barang terjual", report.totals.items],
      ["Laba kotor", report.totals.profit],
      ["Piutang", report.totals.receivable],
      [],
      ["Tanggal", "Jumlah transaksi", "Omzet"],
      ...report.daily.map((row) => [row.key, row.orders, row.revenue]),
      [],
      ["Produk Terlaris", "Qty", "Omzet", "Laba"],
      ...report.topProducts.map((row) => [
        row.name,
        row.qty,
        row.revenue,
        row.profit,
      ]),
      [],
      ["Stok Menipis", "Stok", "Minimum", "Satuan"],
      ...report.lowStock.map((row) => [
        `${row.code} - ${row.name}`,
        row.stock,
        row.minStock,
        row.unit,
      ]),
      [],
      ["Piutang", "Tanggal", "Total", "Dibayar", "Sisa"],
      ...report.receivables.map((row) => [
        row.invoiceNumber,
        row.createdAt,
        row.total,
        row.paidAmount,
        row.due,
      ]),
    ];
    const csv =
      "\uFEFF" +
      rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-penjualan-${report.from}-${report.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {printStyle}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Laporan</h1>
          <p className="text-[12.5px] font-medium text-[#5D6370]">
            Penjualan harian dan bulanan, produk terlaris, stok menipis, piutang.
          </p>
        </div>
        <div className="no-print flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="rep-from" className="text-[11px]">Dari</Label>
            <Input
              id="rep-from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-9 w-40"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rep-to" className="text-[11px]">Sampai</Label>
            <Input
              id="rep-to"
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-9 w-40"
            />
          </div>
          <Button type="button" variant="outline" className="h-9" onClick={exportCsv} disabled={!report}>
            <Download className="mr-1.5 h-4 w-4" />
            Export Excel
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-4 w-4" />
            Cetak PDF
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-[12px] border border-[#F5C2C7] bg-[#FDECEC] p-4 text-[12px] font-semibold text-[#C81E28]">
          {error instanceof Error ? error.message : "Gagal memuat laporan."}
        </div>
      ) : report ? (
        <>
          <p className="text-[11.5px] font-semibold text-[#5D6370]">
            Periode {formatDate(report.from)} – {formatDate(report.to)}
          </p>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Omzet", value: formatRupiah(report.totals.revenue) },
              { label: "Transaksi", value: String(report.totals.orders) },
              { label: "Laba Kotor", value: formatRupiah(report.totals.profit) },
              { label: "Piutang", value: formatRupiah(report.totals.receivable) },
              { label: "Terbayar", value: formatRupiah(report.totals.paid) },
              { label: "Rata-rata", value: formatRupiah(report.totals.average) },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-[12px] border border-[#E3E5E9] bg-white p-3"
              >
                <p className="text-[10px] font-extrabold tracking-[0.4px] text-[#5D6370]">
                  {card.label.toUpperCase()}
                </p>
                <p className="mt-1 text-[16px] font-extrabold tracking-[-0.4px]">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[14px] border border-[#E3E5E9] bg-white p-4">
              <h2 className="text-[13px] font-extrabold">Penjualan Harian</h2>
              <ChartContainer config={REVENUE_CONFIG} className="mt-2 h-[220px] w-full">
                <BarChart data={report.daily} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E3E5E9" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={10} interval="preserveStartEnd" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ChartContainer>
            </div>
            <div className="rounded-[14px] border border-[#E3E5E9] bg-white p-4">
              <h2 className="text-[13px] font-extrabold">Penjualan Bulanan (6 bulan)</h2>
              <ChartContainer config={REVENUE_CONFIG} className="mt-2 h-[220px] w-full">
                <BarChart data={report.monthly} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E3E5E9" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={10} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ChartContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[14px] border border-[#E3E5E9] bg-white p-4">
              <h2 className="mb-2 text-[13px] font-extrabold">Produk Terlaris</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Omzet</TableHead>
                    <TableHead className="text-right">Laba</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.topProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-4 text-center text-[#5D6370]">
                        Belum ada penjualan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.topProducts.map((row) => (
                      <TableRow key={row.name}>
                        <TableCell className="text-[11.5px] font-semibold">{row.name}</TableCell>
                        <TableCell className="text-right text-[11.5px]">{row.qty}</TableCell>
                        <TableCell className="text-right text-[11.5px]">{formatRupiah(row.revenue)}</TableCell>
                        <TableCell className="text-right text-[11.5px]">{formatRupiah(row.profit)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="rounded-[14px] border border-[#E3E5E9] bg-white p-4">
              <h2 className="mb-2 text-[13px] font-extrabold">Stok Menipis</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-right">Stok</TableHead>
                    <TableHead className="text-right">Min</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.lowStock.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="py-4 text-center text-[#5D6370]">
                        Semua stok aman.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.lowStock.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="text-[11.5px] font-semibold">
                          {row.code} · {row.name}
                        </TableCell>
                        <TableCell className="text-right text-[11.5px] font-bold text-[#C81E28]">
                          {row.stock} {row.unit}
                        </TableCell>
                        <TableCell className="text-right text-[11.5px]">{row.minStock}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="rounded-[14px] border border-[#E3E5E9] bg-white p-4">
            <h2 className="mb-2 text-[13px] font-extrabold">Piutang</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Dibayar</TableHead>
                  <TableHead className="text-right">Sisa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.receivables.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-4 text-center text-[#5D6370]">
                      Tidak ada piutang.
                    </TableCell>
                  </TableRow>
                ) : (
                  report.receivables.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-mono text-[11px]">{row.invoiceNumber}</TableCell>
                      <TableCell className="text-[11px]">{formatDateTime(row.createdAt)}</TableCell>
                      <TableCell className="text-[11.5px]">{row.customerName || "Umum"}</TableCell>
                      <TableCell className="text-right text-[11.5px]">{formatRupiah(row.total)}</TableCell>
                      <TableCell className="text-right text-[11.5px]">{formatRupiah(row.paidAmount)}</TableCell>
                      <TableCell className="text-right text-[11.5px] font-bold text-[#C81E28]">
                        {formatRupiah(row.due)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN]}>
      <ReportsContent />
    </RoleGate>
  );
}
