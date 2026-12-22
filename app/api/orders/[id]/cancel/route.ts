import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { cancelOrder } from "@/services/orders";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;
  try {
    const { id } = await params;
    const order = await cancelOrder(
      t.clientId,
      { userId: t.userId, userName: t.userName },
      id,
    );
    return NextResponse.json(order);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
