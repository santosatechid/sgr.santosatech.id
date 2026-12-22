import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import PrintButton from "@/components/print/printButton";
import { formatDate } from "@/lib/format";
import { auth } from "@/services/auth/auth";
import { getOrderForPrint } from "@/services/orders";

export const dynamic = "force-dynamic";

export default async function DeliveryNotePage({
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
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-[26px] font-extrabold tracking-tight">SURAT JALAN</h1>
            <p className="font-mono text-[12px] font-bold">{order.invoiceNumber}</p>
            <p className="text-[11px]">Tanggal: {formatDate(order.createdAt)}</p>
          </div>
        </header>

        <section className="mt-4 grid grid-cols-2 gap-6 text-[12px]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
              Penerima
            </p>
            <p className="font-bold">{order.customerName || "Pelanggan umum"}</p>
            {order.customerPhone ? <p>{order.customerPhone}</p> : null}
            {order.customerAddress ? <p>{order.customerAddress}</p> : null}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
              Catatan
            </p>
            <p>{order.note || "—"}</p>
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-y bg-neutral-100 text-left">
              <th className="p-2">No</th>
              <th className="p-2">Kode</th>
              <th className="p-2">Nama Barang</th>
              <th className="p-2 text-right">Jumlah</th>
              <th className="p-2 text-right">Panjang</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={item.id} className="border-b align-top">
                <td className="p-2">{index + 1}</td>
                <td className="p-2 font-mono text-[11px]">{item.productCode}</td>
                <td className="p-2">{item.productName}</td>
                <td className="p-2 text-right">
                  {item.qty} {item.unit}
                </td>
                <td className="p-2 text-right">
                  {item.lengthM ? `${item.lengthM} m` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="mt-16 grid grid-cols-2 gap-8 text-center text-[12px]">
          <div>
            <p className="border-t pt-1">Pengirim</p>
          </div>
          <div>
            <p className="border-t pt-1">Penerima</p>
          </div>
        </footer>
      </article>
    </>
  );
}
