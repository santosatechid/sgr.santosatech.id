import { headers } from "next/headers";
import { redirect } from "next/navigation";

import DashboardShell from "@/components/layout/dashboardShell";
import { auth } from "@/services/auth/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/auth/signIn");

  return <DashboardShell>{children}</DashboardShell>;
}
