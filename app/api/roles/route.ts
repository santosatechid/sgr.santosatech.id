import { type NextRequest, NextResponse } from "next/server";

import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { prisma } from "@/services/prisma";

export async function GET(request: NextRequest) {
  const t = await resolveClient(request);
  if (!t.ok) return t.response;
  try {
    const roles = await prisma.role.findMany({
      where: { clientId: t.clientId },
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        permissions: true,
        _count: { select: { userData: true } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(roles);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
