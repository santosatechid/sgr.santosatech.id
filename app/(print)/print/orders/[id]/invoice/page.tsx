import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import PrintButton from "@/components/print/printButton";
import {
  formatDate,
  formatRupiah,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import { auth } from "@/services/auth/auth";
import { getOrderForPrint } from "@/services/orders";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/auth/signIn");

  const { id } = await params;
  const order = await getOrderForPrint(id);
  if (!order) notFound();

  const company = order.client;
  const logo = company.logoUrl || "/logo-sgr.png";
  const due = order.total - order.paidAmount;

  return (
    <>
      <PrintButton />
      <article className="print-page mx-auto rounded bg-white p-8 shadow-sm">
        <header className="flex items-start justify-between gap-6 border-b pb-4">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt={company.name} className="h-16 w-auto" />
            <div className="text-[12px] leading-relaxed">
              <p className="text-[16px] font-bold">{company.name}</p>
              {company.address ? <p>{company.address}</p> : null}
              <p>
                {[company.phone, company.email].filter(Boolean).join(" · ")}
              </p>
              {company.npwp ? <p>NPWP: {company.npwp}</p> : null}
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-[26px] font-extrabold tracking-tight">INVOICE</h1>
            <p className="font-mono text-[12px] font-bold">{order.invoiceNumber}</p>
            <p className="text-[11px]">Tanggal: {formatDate(order.createdAt)}</p>
            {order.status === "cancelled" ? (
              <p className="mt-1 inline-block border border-red-600 px-2 py-0.5 text-[11px] font-bold text-red-600">
                DIBATALKAN
              </p>
            ) : null}
          </div>
        </header>

        <section className="mt-4 flex justify-between gap-6 text-[12px]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
              Kepada
            </p>
            <p className="font-bold">{order.customerName || "Pelanggan umum"}</p>
            {order.customerPhone ? <p>{order.customerPhone}</p> : null}
            {order.customerAddress ? <p>{order.customerAddress}</p> : null}
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
              Status Pembayaran
            </p>
            <p className="font-bold">
              {PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}
            </p>
            <p>{PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}</p>
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-y bg-neutral-100 text-left">
              <th className="p-2">No</th>
              <th className="p-2">Produk</th>
              <th className="p-2 text-right">Qty</th>
              <th className="p-2 text-right">Panjang</th>
              <th className="p-2 text-right">Harga</th>
              <th className="p-2 text-right">Diskon</th>
              <th className="p-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={item.id} className="border-b align-top">
                <td className="p-2">{index + 1}</td>
                <td className="p-2">
                  <p className="font-semibold">{item.productName}</p>
                  <p className="text-[10px] text-neutral-500">{item.productCode}</p>
                </td>
                <td className="p-2 text-right">
                  {item.qty} {item.unit}
                </td>
                <td className="p-2 text-right">
                  {item.lengthM ? `${item.lengthM} m` : "—"}
                </td>
                <td className="p-2 text-right">{formatRupiah(item.unitPrice)}</td>
                <td className="p-2 text-right">{formatRupiah(item.discount)}</td>
                <td className="p-2 text-right font-semibold">
                  {formatRupiah(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-4 flex justify-end">
          <div className="w-full max-w-xs space-y-1 text-[12px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Diskon transaksi</span>
              <span>-{formatRupiah(order.discount)}</span>
            </div>
            <div className="flex justify-between">
              <span>PPN</span>
              <span>{formatRupiah(order.tax)}</span>
            </div>
            <div className="flex justify-between border-t pt-1 text-[14px] font-extrabold">
              <span>Total</span>
              <span>{formatRupiah(order.total)}</span>
            </div>
            <div className="flex justify-between">
              <span>Dibayar</span>
              <span>{formatRupiah(order.paidAmount)}</span>
            </div>
            {order.changeAmount > 0 ? (
              <div className="flex justify-between">
                <span>Kembalian</span>
                <span>{formatRupiah(order.changeAmount)}</span>
              </div>
            ) : null}
            {due > 0 ? (
              <div className="flex justify-between font-bold text-red-600">
                <span>Sisa piutang</span>
                <span>{formatRupiah(due)}</span>
              </div>
            ) : null}
          </div>
        </section>

        {order.note ||
        company.bankName ||
        company.bankAccountNumber ? (
          <section className="mt-6 border-t pt-3 text-[11px] leading-relaxed">
            {order.note ? <p>Catatan: {order.note}</p> : null}
            {company.bankName || company.bankAccountNumber ? (
              <p>
                Pembayaran transfer:{" "}
                {[
                  company.bankName,
                  company.bankAccountNumber,
                  company.bankAccountName
                    ? `a.n. ${company.bankAccountName}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </section>
        ) : null}

        <footer className="mt-8 flex justify-between text-[11px]">
          <p>Dibuat oleh: {order.createdByName || "—"}</p>
          <div className="w-48 border-t pt-1 text-center">Hormat kami</div>
        </footer>
      </article>
    </>
  );
}
