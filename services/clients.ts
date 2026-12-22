import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { auth } from "@/services/auth/auth";
import { prisma } from "@/services/prisma";

export type ClientContext =
  | {
      ok: true;
      clientId: string;
      userId: string;
      userName: string;
      roleName: string;
    }
  | { ok: false; response: NextResponse };

export function clientUnauthorized(message = "Sesi tidak ditemukan") {
  return NextResponse.json({ success: false, message }, { status: 401 });
}

export function clientForbidden(message = "Akses ditolak") {
  return NextResponse.json({ success: false, message }, { status: 403 });
}

/** Profil perusahaan tunggal PT Sarana Group Roof. */
export async function getCompany() {
  return prisma.client.findFirst({ orderBy: { createdAt: "asc" } });
}

/**
 * Resolve sesi + profil perusahaan. Data selalu milik satu Client (single
 * company); tidak ada pemilihan tenant.
 */
export async function resolveClient(
  request: NextRequest,
  options?: { roles?: readonly string[] },
): Promise<ClientContext> {
  const session = await auth.api.getSession({ headers: request.headers });
  const userId = session?.user?.id;
  if (!userId) return { ok: false, response: clientUnauthorized() };

  const [company, userData, user] = await Promise.all([
    getCompany(),
    prisma.userData.findUnique({
      where: { userId },
      select: {
        name: true,
        clientId: true,
        isActive: true,
        role: { select: { name: true, isActive: true } },
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, role: true, clientId: true },
    }),
  ]);

  if (!company) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Profil perusahaan belum diatur" },
        { status: 500 },
      ),
    };
  }
  if (!userData?.isActive) {
    return {
      ok: false,
      response: clientForbidden("Akun tidak aktif atau belum terdaftar"),
    };
  }

  const roleName =
    userData.role?.isActive && userData.role.name
      ? userData.role.name
      : user?.role === "admin"
        ? ROLE_ADMIN
        : null;

  if (!roleName) {
    return { ok: false, response: clientForbidden("Role pengguna belum diatur") };
  }
  if (options?.roles && !options.roles.includes(roleName)) {
    return {
      ok: false,
      response: clientForbidden(
        `Akses ditolak. Hanya role: ${options.roles.join(", ")}`,
      ),
    };
  }

  return {
    ok: true,
    clientId: userData.clientId ?? company.id,
    userId,
    userName: userData.name ?? user?.name ?? session.user.name,
    roleName,
  };
}
