"use client";

import { type ReactNode } from "react";

import Loading from "@/components/common/loading";
import Unauthorized from "@/components/common/unauthorized";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import { useSession } from "@/services/auth/authClients";

export default function RoleGate({
  roles,
  children,
}: {
  roles: readonly string[];
  children: ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const { data: me, isLoading } = useGetUserByIdBetterAuth(
    session?.user?.id ?? "",
  );

  if (isPending || (session?.user && isLoading)) return <Loading />;
  if (!session?.user) return null;
  if (!me?.role?.name || !roles.includes(me.role.name)) {
    return <Unauthorized />;
  }
  return <>{children}</>;
}
