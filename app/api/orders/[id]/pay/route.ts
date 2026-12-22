import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN, ROLE_KASIR } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { addOrderPayment } from "@/services/orders";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN, ROLE_KASIR] });
  if (!t.ok) return t.response;
  try {
    const { id } = await params;
    const body = await request.json();
    return NextResponse.json(
      await addOrderPayment(t.clientId, { ...body, id }),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
