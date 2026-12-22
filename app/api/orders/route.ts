import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN, ROLE_GUDANG, ROLE_KASIR } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { createOrder, listOrders } from "@/services/orders";

export async function GET(request: NextRequest) {
  const t = await resolveClient(request, {
    roles: [ROLE_ADMIN, ROLE_KASIR, ROLE_GUDANG],
  });
  if (!t.ok) return t.response;
  try {
    const params = request.nextUrl.searchParams;
    return NextResponse.json(
      await listOrders(t.clientId, {
        status: params.get("status"),
        paymentStatus: params.get("paymentStatus"),
      }),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN, ROLE_KASIR] });
  if (!t.ok) return t.response;
  try {
    const body = await request.json();
    const order = await createOrder(
      t.clientId,
      { userId: t.userId, userName: t.userName, roleName: t.roleName },
      body,
    );
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
