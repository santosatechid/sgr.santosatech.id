import { type NextRequest, NextResponse } from "next/server";

import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { prisma } from "@/services/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const t = await resolveClient(request);
  if (!t.ok) return t.response;
  const { id } = await params;
  try {
    const user = await prisma.userData.findFirst({
      where: { userId: id, clientId: t.clientId },
      include: { role: true },
    });
    return NextResponse.json(user?.role ?? null);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
