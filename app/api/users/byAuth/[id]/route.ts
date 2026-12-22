import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { handlePrismaError } from "@/services/errorHandler";
import { prisma } from "@/services/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const t = await resolveClient(request);
  if (!t.ok) return t.response;
  const { id } = await params;
  if (id !== t.userId && t.roleName !== ROLE_ADMIN) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak" },
      { status: 403 },
    );
  }
  try {
    const user = await prisma.userData.findFirst({
      where: { userId: id, clientId: t.clientId },
      include: { role: true, user: true },
    });
    return NextResponse.json(user);
  } catch (error) {
    return handlePrismaError(error);
  }
}
