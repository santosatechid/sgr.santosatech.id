"use client";

import { type ReactNode } from "react";

import PosDock from "@/components/pos/PosDock";

export default function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="landing-theme bg-background min-h-[100dvh] pb-[calc(62px+env(safe-area-inset-bottom))]">
      <main className="mx-auto w-full max-w-[1440px] p-4 md:p-6">{children}</main>
      <PosDock />
    </div>
  );
}
