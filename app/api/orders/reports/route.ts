import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import { getSalesReport } from "@/services/orders";

export async function GET(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;
  try {
    const params = request.nextUrl.searchParams;
    return NextResponse.json(
      await getSalesReport(t.clientId, {
        from: params.get("from"),
        to: params.get("to"),
      }),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
