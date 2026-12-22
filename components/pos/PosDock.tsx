"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Boxes,
  Building2,
  House,
  LogOut,
  ReceiptText,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alertDialog";
import { NAV_ITEMS } from "@/lib/roles";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import { signOut, useSession } from "@/services/auth/authClients";

const ICONS: Record<string, LucideIcon> = {
  "/dashboard": House,
  "/dashboard/products": Boxes,
  "/dashboard/customers": Users,
  "/dashboard/orders": ReceiptText,
  "/dashboard/reports": BarChart3,
  "/dashboard/users": UserCog,
  "/dashboard/company": Building2,
};

export default function PosDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const { data: userData } = useGetUserByIdBetterAuth(
    session?.user?.id ?? "",
  );
  const roleName = userData?.role?.name ?? "";

  const items = NAV_ITEMS.filter((item) =>
    (item.roles as readonly string[]).includes(roleName),
  );

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOut();
      router.replace("/auth/signIn");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3E5E9] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div
          className="mx-auto grid h-[62px] max-w-[820px]"
          style={{
            gridTemplateColumns: `repeat(${Math.max(items.length + 1, 1)}, minmax(0, 1fr))`,
          }}
        >
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold text-[#7C8290] transition-colors hover:text-[#16181D]"
          >
            <LogOut className="h-[19px] w-[19px]" strokeWidth={1.8} />
            Keluar
          </button>
          {items.map(({ href, label }) => {
            const Icon = ICONS[href] ?? House;
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold transition-colors ${
                  active
                    ? "text-[#1D4ED8]"
                    : "text-[#7C8290] hover:text-[#16181D]"
                }`}
              >
                <Icon
                  className="h-[19px] w-[19px]"
                  strokeWidth={active ? 2.4 : 1.8}
                />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari akun?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda yakin mau keluar? Sesi akan diakhiri dan kembali ke halaman
              masuk.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleLogout()}
              disabled={loading}
            >
              {loading ? "Keluar..." : "Keluar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
