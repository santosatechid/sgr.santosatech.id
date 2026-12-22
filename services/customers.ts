import { AppError } from "@/services/errors";
import { prisma } from "@/services/prisma";

function text(value: unknown, label: string, max: number, required = false) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new AppError(`${label} wajib diisi`, 400);
    return null;
  }
  if (typeof value !== "string") throw new AppError(`${label} tidak valid`, 400);
  const trimmed = value.trim();
  if (required && !trimmed) throw new AppError(`${label} wajib diisi`, 400);
  if (trimmed.length > max) throw new AppError(`${label} maksimal ${max} karakter`, 400);
  return trimmed || null;
}

function priceType(value: unknown) {
  const type = text(value, "Tipe harga", 16) ?? "eceran";
  if (type !== "eceran" && type !== "proyek") {
    throw new AppError("Tipe harga harus eceran atau proyek", 400);
  }
  return type;
}

export async function listCustomers(clientId: string) {
  return prisma.customer.findMany({
    where: { clientId },
    orderBy: { name: "asc" },
  });
}

export async function createCustomer(clientId: string, input: Record<string, unknown>) {
  return prisma.customer.create({
    data: {
      clientId,
      name: text(input.name, "Nama pelanggan", 160, true)!,
      phone: text(input.phone, "Telepon", 40),
      address: text(input.address, "Alamat", 500),
      priceType: priceType(input.priceType),
      isActive: input.isActive !== false,
    },
  });
}

export async function updateCustomer(clientId: string, input: Record<string, unknown>) {
  const id = text(input.id, "ID", 64, true)!;
  const owned = await prisma.customer.findFirst({
    where: { id, clientId },
    select: { id: true },
  });
  if (!owned) throw new AppError("Pelanggan tidak ditemukan", 404);

  return prisma.customer.update({
    where: { id },
    data: {
      name: text(input.name, "Nama pelanggan", 160, true)!,
      phone: text(input.phone, "Telepon", 40),
      address: text(input.address, "Alamat", 500),
      priceType: priceType(input.priceType),
      isActive: input.isActive !== false,
    },
  });
}

export async function deleteCustomer(clientId: string, rawId: unknown) {
  const id = text(rawId, "ID", 64, true)!;
  const owned = await prisma.customer.findFirst({
    where: { id, clientId },
    select: { id: true },
  });
  if (!owned) throw new AppError("Pelanggan tidak ditemukan", 404);
  return prisma.customer.delete({ where: { id } });
}
