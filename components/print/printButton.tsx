"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function PrintButton({ backHref = "/dashboard/orders" }: { backHref?: string }) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
      <Button asChild variant="outline">
        <Link href={backHref}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Kembali
        </Link>
      </Button>
      <Button type="button" onClick={() => window.print()}>
        <Printer className="mr-1.5 h-4 w-4" />
        Cetak
      </Button>
    </div>
  );
}
