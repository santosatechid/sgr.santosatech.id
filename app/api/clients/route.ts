import { type NextRequest, NextResponse } from "next/server";

import { ROLE_ADMIN } from "@/lib/roles";
import { resolveClient } from "@/services/clients";
import { AppError, apiErrorResponse } from "@/services/errors";
import { prisma } from "@/services/prisma";

export async function GET(request: NextRequest) {
  const t = await resolveClient(request);
  if (!t.ok) return t.response;

  const client = await prisma.client.findUnique({
    where: { id: t.clientId },
    include: {
      _count: { select: { users: true, roles: true, products: true, customers: true, orders: true } },
    },
  });
  return NextResponse.json(client);
}

function optionalText(value: unknown, label: string, max: number) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new AppError(`${label} tidak valid`, 400);
  const text = value.trim();
  if (text.length > max) throw new AppError(`${label} maksimal ${max} karakter`, 400);
  return text || null;
}

export async function PUT(request: NextRequest) {
  const t = await resolveClient(request, { roles: [ROLE_ADMIN] });
  if (!t.ok) return t.response;

  try {
    const body = await request.json();
    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    if (body.name !== undefined && name.length < 2) {
      throw new AppError("Nama perusahaan minimal 2 karakter", 400);
    }
    const taxPercent =
      body.taxPercent === undefined ? undefined : Number(body.taxPercent);
    if (
      taxPercent !== undefined &&
      (!Number.isInteger(taxPercent) || taxPercent < 0 || taxPercent > 100)
    ) {
      throw new AppError("Persentase PPN harus bilangan bulat 0 - 100", 400);
    }

    const client = await prisma.client.update({
      where: { id: t.clientId },
      data: {
        ...(body.name !== undefined ? { name } : {}),
        ...(body.email !== undefined
          ? { email: optionalText(body.email, "Email", 160) }
          : {}),
        ...(body.phone !== undefined
          ? { phone: optionalText(body.phone, "Telepon", 40) }
          : {}),
        ...(body.address !== undefined
          ? { address: optionalText(body.address, "Alamat", 500) }
          : {}),
        ...(body.npwp !== undefined
          ? { npwp: optionalText(body.npwp, "NPWP", 40) }
          : {}),
        ...(body.logoUrl !== undefined
          ? { logoUrl: optionalText(body.logoUrl, "Logo", 500) }
          : {}),
        ...(body.bankName !== undefined
          ? { bankName: optionalText(body.bankName, "Nama bank", 80) }
          : {}),
        ...(body.bankAccountName !== undefined
          ? {
              bankAccountName: optionalText(
                body.bankAccountName,
                "Nama pemilik rekening",
                120,
              ),
            }
          : {}),
        ...(body.bankAccountNumber !== undefined
          ? {
              bankAccountNumber: optionalText(
                body.bankAccountNumber,
                "Nomor rekening",
                40,
              ),
            }
          : {}),
        ...(body.taxEnabled !== undefined
          ? { taxEnabled: body.taxEnabled === true }
          : {}),
        ...(taxPercent !== undefined ? { taxPercent } : {}),
      },
    });

    return NextResponse.json(client);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
