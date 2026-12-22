import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { apiErrorResponse } from "@/services/errors";
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from "@/services/products";

export async function GET(request: NextRequest) {
  const t = await resolveClient(request);
  if (!t.ok) return t.response;
  try {
    return NextResponse.json(await listProducts(t.clientId));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;
  try {
    const body = await request.json();
    return NextResponse.json(await createProduct(t.clientId, body), {
      status: 201,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;
  try {
    const body = await request.json();
    return NextResponse.json(await updateProduct(t.clientId, body));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;
  try {
    const { id } = await request.json();
    await deleteProduct(t.clientId, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
