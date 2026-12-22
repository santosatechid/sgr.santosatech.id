import { type ReactNode } from "react";

export default function PrintLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-neutral-100 py-6 text-black">
      <style>{`@media print {
        nav, .no-print { display: none !important; }
        body { background: #fff !important; }
        .print-page { box-shadow: none !important; margin: 0 !important; max-width: none !important; }
        @page { margin: 14mm; }
      }`}</style>
      <main className="mx-auto max-w-4xl px-4">{children}</main>
    </div>
  );
}
