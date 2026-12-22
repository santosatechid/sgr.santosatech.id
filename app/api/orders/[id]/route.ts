import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN, ROLE_GUDANG, ROLE_KASIR } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { getOrder } from "@/services/orders";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const t = await resolveClient(request, {
    roles: [ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG],
  });
  if (!t.ok) return t.response;
  try {
    const { id } = await params;
    return NextResponse.json(await getOrder(t.clientId, id));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
