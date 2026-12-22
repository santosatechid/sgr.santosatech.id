"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function Unauthorized() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Alert variant="destructive">
          <ShieldAlert className="h-5 w-5" />
          <AlertTitle>Akses Ditolak</AlertTitle>
          <AlertDescription>
            Halaman ini khusus role Admin. Hubungi Admin perusahaan bila Anda
            membutuhkan akses.
          </AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/dashboard">Kembali ke Dasbor</Link>
        </Button>
      </div>
    </div>
  );
}
