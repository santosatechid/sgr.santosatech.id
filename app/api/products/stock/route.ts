import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN, ROLE_GUDANG } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { adjustProductStock } from "@/services/products";

export async function POST(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN, ROLE_GUDANG] });
  if (!t.ok) return t.response;
  try {
    const body = await request.json();
    return NextResponse.json(await adjustProductStock(t.clientId, body));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
