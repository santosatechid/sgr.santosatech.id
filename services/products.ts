import { prisma } from "@/services/prisma";
import { AppError } from "@/services/errors";

const MAX_PRICE = 1_000_000_000;
const MAX_STOCK = 1_000_000;

function text(value: unknown, label: string, max: number, required = false) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new AppError(`${label} wajib diisi`, 400);
    return null;
  }
  if (typeof value !== "string") throw new AppError(`${label} tidak valid`, 400);
  const trimmed = value.trim();
  if (required && !trimmed) throw new AppError(`${label} wajib diisi`, 400);
  if (trimmed.length > max) {
    throw new AppError(`${label} maksimal ${max} karakter`, 400);
  }
  return trimmed || null;
}

function money(value: unknown, label: string) {
  if (value === undefined || value === null || value === "") return 0;
  const number = typeof value === "string" ? Number(value) : value;
  if (
    typeof number !== "number" ||
    !Number.isSafeInteger(number) ||
    number < 0 ||
    number > MAX_PRICE
  ) {
    throw new AppError(`${label} harus bilangan bulat 0 - ${MAX_PRICE}`, 400);
  }
  return number;
}

function stockNumber(value: unknown, label: string) {
  const number = typeof value === "string" ? Number(value) : value;
  if (
    typeof number !== "number" ||
    !Number.isSafeInteger(number) ||
    number < 0 ||
    number > MAX_STOCK
  ) {
    throw new AppError(`${label} harus bilangan bulat 0 - ${MAX_STOCK}`, 400);
  }
  return number;
}

function unitValue(value: unknown) {
  const unit = text(value, "Satuan", 16) ?? "lembar";
  if (!["lembar", "meter", "pcs"].includes(unit)) {
    throw new AppError("Satuan harus lembar, meter, atau pcs", 400);
  }
  return unit;
}

export async function listProducts(clientId: string) {
  return prisma.product.findMany({
    where: { clientId },
    orderBy: [{ roofType: "asc" }, { name: "asc" }, { size: "asc" }],
  });
}

export type ProductInput = Record<string, unknown> & { id?: string };

function productData(input: ProductInput) {
  return {
    code: text(input.code, "Kode produk", 40, true)!,
    name: text(input.name, "Nama produk", 160, true)!,
    roofType: text(input.roofType, "Jenis atap", 80),
    brand: text(input.brand, "Merek", 80),
    thickness: text(input.thickness, "Ketebalan", 40),
    color: text(input.color, "Warna", 40),
    size: text(input.size, "Ukuran", 80),
    unit: unitValue(input.unit),
    purchasePrice: money(input.purchasePrice, "Harga beli"),
    price: money(input.price, "Harga jual"),
    projectPrice: money(input.projectPrice, "Harga proyek"),
    stock: stockNumber(input.stock ?? 0, "Stok"),
    minStock: stockNumber(input.minStock ?? 0, "Stok minimum"),
    isActive: input.isActive !== false,
  };
}

export async function createProduct(clientId: string, input: ProductInput) {
  const data = productData(input);
  const duplicate = await prisma.product.findUnique({
    where: { clientId_code: { clientId, code: data.code } },
    select: { id: true },
  });
  if (duplicate) throw new AppError(`Kode produk ${data.code} sudah ada`, 409);
  return prisma.product.create({ data: { ...data, clientId } });
}

export async function updateProduct(clientId: string, input: ProductInput) {
  const id = text(input.id, "ID", 64, true)!;
  const owned = await prisma.product.findFirst({
    where: { id, clientId },
    select: { id: true },
  });
  if (!owned) throw new AppError("Produk tidak ditemukan", 404);

  const data = productData(input);
  const duplicate = await prisma.product.findFirst({
    where: { clientId, code: data.code, id: { not: id } },
    select: { id: true },
  });
  if (duplicate) throw new AppError(`Kode produk ${data.code} sudah ada`, 409);

  return prisma.product.update({ where: { id }, data });
}

export async function deleteProduct(clientId: string, rawId: unknown) {
  const id = text(rawId, "ID", 64, true)!;
  const owned = await prisma.product.findFirst({
    where: { id, clientId },
    select: { id: true },
  });
  if (!owned) throw new AppError("Produk tidak ditemukan", 404);
  return prisma.product.delete({ where: { id } });
}

export async function adjustProductStock(
  clientId: string,
  input: { id?: unknown; mode?: unknown; amount?: unknown },
) {
  const id = text(input.id, "ID", 64, true)!;
  const amount = stockNumber(input.amount, "Jumlah");
  if (amount <= 0) throw new AppError("Jumlah harus lebih dari 0", 400);
  const mode = input.mode;
  if (mode !== "in" && mode !== "out" && mode !== "set") {
    throw new AppError("Mode stok tidak valid", 400);
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({ where: { id, clientId } });
    if (!product) throw new AppError("Produk tidak ditemukan", 404);

    if (mode === "out" && product.stock < amount) {
      throw new AppError("Stok tidak cukup untuk dikurangi", 400);
    }
    const nextStock =
      mode === "in"
        ? product.stock + amount
        : mode === "out"
          ? product.stock - amount
          : amount;
    if (nextStock > MAX_STOCK) {
      throw new AppError(`Stok maksimal ${MAX_STOCK}`, 400);
    }
    return tx.product.update({ where: { id }, data: { stock: nextStock } });
  });
}
