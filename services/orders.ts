import { ROLE_ADMIN } from "@/lib/roles";
import { AppError } from "@/services/errors";
import { getCompany } from "@/services/clients";
import { prisma } from "@/services/prisma";

const MAX_ORDER_ITEMS = 100;
const MAX_QTY = 100_000;
const MAX_LENGTH = 10_000;
const MAX_TOTAL = 1_000_000_000_000;
const MAX_REPORT_DAYS = 366;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function nonNegInt(value: unknown, label: string, fallback?: number) {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) {
    return fallback;
  }
  const number = typeof value === "string" ? Number(value) : value;
  if (
    typeof number !== "number" ||
    !Number.isSafeInteger(number) ||
    number < 0 ||
    number > MAX_TOTAL
  ) {
    throw new AppError(`${label} harus bilangan bulat >= 0`, 400);
  }
  return number;
}

function optionalText(value: unknown, label: string, max: number) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new AppError(`${label} tidak valid`, 400);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new AppError(`${label} maksimal ${max} karakter`, 400);
  return trimmed || null;
}

function jakartaDayKey(reference: Date) {
  const local = new Date(reference.getTime() + WIB_OFFSET_MS);
  const month = String(local.getUTCMonth() + 1).padStart(2, "0");
  const day = String(local.getUTCDate()).padStart(2, "0");
  return `${local.getUTCFullYear()}${month}${day}`;
}

type ParsedItem = {
  productId: string;
  qty: number;
  lengthM: number | null;
  discount: number;
};

function parseItems(raw: unknown): ParsedItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AppError("Transaksi minimal berisi satu item", 400);
  }
  if (raw.length > MAX_ORDER_ITEMS) {
    throw new AppError(`Maksimal ${MAX_ORDER_ITEMS} item per transaksi`, 400);
  }
  const byProduct = new Map<string, ParsedItem>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") {
      throw new AppError("Item transaksi tidak valid", 400);
    }
    const item = entry as Record<string, unknown>;
    const productId = optionalText(item.productId, "Produk", 64);
    if (!productId) throw new AppError("Produk wajib dipilih", 400);
    const qty = nonNegInt(item.qty, "Jumlah");
    if (qty < 1 || qty > MAX_QTY) {
      throw new AppError(`Jumlah item harus 1-${MAX_QTY}`, 400);
    }
    let lengthM: number | null = null;
    if (item.lengthM !== undefined && item.lengthM !== null && item.lengthM !== "") {
      const length = Number(item.lengthM);
      if (!Number.isFinite(length) || length <= 0 || length > MAX_LENGTH) {
        throw new AppError(`Panjang harus 0 - ${MAX_LENGTH} meter`, 400);
      }
      lengthM = Math.round(length * 1000) / 1000;
    }
    const discount = nonNegInt(item.discount, "Diskon item", 0);
    const existing = byProduct.get(productId);
    if (existing) {
      existing.qty += qty;
    } else {
      byProduct.set(productId, { productId, qty, lengthM, discount });
    }
  }
  return Array.from(byProduct.values());
}

export type CreateOrderInput = {
  customerId?: unknown;
  customerName?: unknown;
  note?: unknown;
  paymentMethod?: unknown;
  paidAmount?: unknown;
  discount?: unknown;
  items?: unknown;
};

export async function createOrder(
  clientId: string,
  actor: { userId: string; userName: string; roleName: string },
  input: CreateOrderInput,
) {
  const company = await getCompany();
  if (!company) throw new AppError("Profil perusahaan belum diatur", 500);

  const items = parseItems(input.items);
  const productIds = items.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, clientId },
  });
  const productById = new Map(products.map((product) => [product.id, product]));

  let customer = null;
  if (input.customerId) {
    const customerId = optionalText(input.customerId, "Pelanggan", 64);
    if (customerId) {
      customer = await prisma.customer.findFirst({
        where: { id: customerId, clientId },
      });
      if (!customer) throw new AppError("Pelanggan tidak ditemukan", 404);
    }
  }

  const paymentMethod = input.paymentMethod === "transfer" ? "transfer" : "cash";
  if (input.paymentMethod !== undefined && !["cash", "transfer"].includes(String(input.paymentMethod))) {
    throw new AppError("Metode pembayaran harus tunai atau transfer", 400);
  }

  let grossTotal = 0;
  let itemDiscountTotal = 0;
  let subtotal = 0;
  const preparedItems = items.map((item) => {
    const product = productById.get(item.productId);
    if (!product) throw new AppError("Produk tidak ditemukan", 404);
    if (!product.isActive) throw new AppError(`Produk ${product.name} tidak aktif`, 400);
    if (product.unit === "meter" && !item.lengthM) {
      throw new AppError(`Panjang ${product.name} wajib diisi`, 400);
    }

    const unitPrice =
      customer?.priceType === "proyek" && product.projectPrice > 0
        ? product.projectPrice
        : product.price;
    if (unitPrice <= 0) {
      throw new AppError(`Harga jual ${product.name} belum diatur`, 400);
    }

    const lengthM = product.unit === "meter" ? item.lengthM : null;
    const lineBase = Math.round(unitPrice * item.qty * (lengthM ?? 1));
    if (lineBase > MAX_TOTAL) throw new AppError("Total item terlalu besar", 400);
    if (item.discount > lineBase) {
      throw new AppError(`Diskon ${product.name} melebihi subtotal`, 400);
    }
    const lineTotal = lineBase - item.discount;
    grossTotal += lineBase;
    itemDiscountTotal += item.discount;
    subtotal += lineTotal;

    return {
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      unit: product.unit,
      qty: item.qty,
      lengthM,
      unitPrice,
      discount: item.discount,
      lineTotal,
    };
  });

  const orderDiscount = nonNegInt(input.discount, "Diskon transaksi", 0);
  if (orderDiscount > subtotal) {
    throw new AppError("Diskon transaksi melebihi subtotal", 400);
  }
  const totalDiscount = itemDiscountTotal + orderDiscount;
  if (actor.roleName !== ROLE_ADMIN) {
    const limit = Math.floor(grossTotal * 0.1);
    if (totalDiscount > limit) {
      throw new AppError(
        `Diskon untuk role ${actor.roleName} maksimal 10% (Rp ${limit.toLocaleString("id-ID")})`,
        400,
      );
    }
  }

  const net = subtotal - orderDiscount;
  const taxPercent = Math.min(100, Math.max(0, company.taxPercent));
  const tax = company.taxEnabled ? Math.round((net * taxPercent) / 100) : 0;
  const total = net + tax;
  if (total > MAX_TOTAL) throw new AppError("Total transaksi terlalu besar", 400);

  const paidInput = nonNegInt(input.paidAmount, "Nominal bayar", total);
  let appliedPaid: number;
  let changeAmount: number;
  if (paymentMethod === "transfer") {
    if (paidInput > total) {
      throw new AppError("Nominal transfer tidak boleh melebihi total", 400);
    }
    appliedPaid = paidInput;
    changeAmount = 0;
  } else {
    appliedPaid = Math.min(paidInput, total);
    changeAmount = Math.max(0, paidInput - total);
  }
  const paymentStatus =
    total === 0 || appliedPaid >= total
      ? "paid"
      : appliedPaid > 0
        ? "partial"
        : "unpaid";

  const customerName =
    customer?.name ?? optionalText(input.customerName, "Nama pelanggan", 160);
  const customerPhone = customer?.phone ?? null;
  const customerAddress = customer?.address ?? null;
  const note = optionalText(input.note, "Catatan", 500);

  const now = new Date();
  const prefix = `INV-${jakartaDayKey(now)}-`;

  return prisma.$transaction(async (tx) => {
    for (const item of preparedItems) {
      const updated = await tx.product.updateMany({
        where: { id: item.productId, clientId, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty } },
      });
      if (updated.count !== 1) {
        throw new AppError(`Stok ${item.productName} tidak cukup`, 400);
      }
    }

    // ponytail: nomor urut dihitung dari jumlah order hari ini. Aman untuk
    // kasir tunggal; transaksi persis bersamaan bisa bentrok nomor invoice.
    const todayCount = await tx.order.count({
      where: { clientId, invoiceNumber: { startsWith: prefix } },
    });
    const invoiceNumber = `${prefix}${String(todayCount + 1).padStart(4, "0")}`;

    return tx.order.create({
      data: {
        clientId,
        invoiceNumber,
        customerId: customer?.id ?? null,
        customerName,
        customerPhone,
        customerAddress,
        note,
        status: "completed",
        paymentStatus,
        paymentMethod,
        subtotal,
        discount: orderDiscount,
        tax,
        total,
        paidAmount: appliedPaid,
        changeAmount,
        createdBy: actor.userId,
        createdByName: actor.userName,
        items: { create: preparedItems },
      },
      include: { items: true, customer: true },
    });
  });
}

export async function listOrders(
  clientId: string,
  filters: { status?: string | null; paymentStatus?: string | null } = {},
) {
  const status = filters.status;
  const paymentStatus = filters.paymentStatus;

  return prisma.order.findMany({
    where: {
      clientId,
      ...(status && status !== "all" ? { status } : {}),
      ...(paymentStatus && paymentStatus !== "all" ? { paymentStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      customer: { select: { id: true, name: true, priceType: true } },
      items: true,
    },
  });
}

export async function getOrder(clientId: string, id: string) {
  const order = await prisma.order.findFirst({
    where: { id, clientId },
    include: {
      customer: true,
      items: true,
      client: true,
    },
  });
  if (!order) throw new AppError("Transaksi tidak ditemukan", 404);
  return order;
}

export async function getOrderForPrint(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, items: true, client: true },
  });
}

export async function cancelOrder(
  clientId: string,
  actor: { userId: string; userName: string },
  rawId: unknown,
) {
  const id = optionalText(rawId, "ID", 64);
  if (!id) throw new AppError("ID transaksi wajib diisi", 400);

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id, clientId },
      include: { items: true },
    });
    if (!order) throw new AppError("Transaksi tidak ditemukan", 404);
    if (order.status === "cancelled") {
      throw new AppError("Transaksi sudah dibatalkan", 400);
    }

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.updateMany({
        where: { id: item.productId, clientId },
        data: { stock: { increment: item.qty } },
      });
    }

    return tx.order.update({
      where: { id },
      data: {
        status: "cancelled",
        cancelledAt: new Date(),
        cancelledBy: actor.userName,
      },
      include: { items: true, customer: true },
    });
  });
}

export async function addOrderPayment(
  clientId: string,
  input: { id?: unknown; amount?: unknown; paymentMethod?: unknown },
) {
  const id = optionalText(input.id, "ID", 64);
  if (!id) throw new AppError("ID transaksi wajib diisi", 400);
  const amount = nonNegInt(input.amount, "Nominal pelunasan");
  if (amount <= 0) throw new AppError("Nominal pelunasan harus lebih dari 0", 400);

  const order = await prisma.order.findFirst({ where: { id, clientId } });
  if (!order) throw new AppError("Transaksi tidak ditemukan", 404);
  if (order.status === "cancelled") {
    throw new AppError("Transaksi yang dibatalkan tidak bisa dibayar", 400);
  }
  const due = order.total - order.paidAmount;
  if (due <= 0) throw new AppError("Transaksi sudah lunas", 400);
  if (amount > due) {
    throw new AppError("Nominal pelunasan melebihi sisa tagihan", 400);
  }
  const paymentMethod =
    input.paymentMethod === "cash" || input.paymentMethod === "transfer"
      ? input.paymentMethod
      : order.paymentMethod;
  const paidAmount = order.paidAmount + amount;

  return prisma.order.update({
    where: { id },
    data: {
      paidAmount,
      paymentMethod,
      paymentStatus: paidAmount >= order.total ? "paid" : "partial",
    },
    include: { items: true, customer: true },
  });
}

export type ReportOrder = {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  customerName: string | null;
  paymentMethod: string;
  total: number;
  paidAmount: number;
  paymentStatus: string;
};

export type SalesReport = {
  from: string;
  to: string;
  totals: {
    revenue: number;
    orders: number;
    items: number;
    average: number;
    paid: number;
    receivable: number;
    profit: number;
  };
  daily: { key: string; label: string; orders: number; revenue: number }[];
  monthly: { key: string; label: string; orders: number; revenue: number }[];
  topProducts: { name: string; qty: number; revenue: number; profit: number }[];
  payments: {
    method: string;
    label: string;
    amount: number;
    paid: number;
    orders: number;
  }[];
  lowStock: {
    id: string;
    code: string;
    name: string;
    unit: string;
    stock: number;
    minStock: number;
  }[];
  receivables: {
    id: string;
    invoiceNumber: string;
    customerName: string | null;
    createdAt: string;
    total: number;
    paidAmount: number;
    due: number;
  }[];
  recent: ReportOrder[];
};

const pad = (value: number) => value.toString().padStart(2, "0");
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const monthKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
const dayLabel = (date: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(date);
const monthLabel = (date: Date) =>
  new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(date);

function parseReportDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new AppError("Tanggal laporan tidak valid", 400);
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime()) || dayKey(date) !== value) {
    throw new AppError("Tanggal laporan tidak valid", 400);
  }
  return date;
}

export async function getSalesReport(
  clientId: string,
  options: { from?: string | null; to?: string | null },
): Promise<SalesReport> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const from = parseReportDay(options.from) ?? today;
  const to = parseReportDay(options.to) ?? from;
  if (to.getTime() < from.getTime()) {
    throw new AppError("Tanggal akhir harus setelah tanggal mulai", 400);
  }
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  if (days > MAX_REPORT_DAYS) {
    throw new AppError(`Rentang laporan maksimal ${MAX_REPORT_DAYS} hari`, 400);
  }
  const end = new Date(to);
  end.setDate(end.getDate() + 1);

  const [orders, monthOrders, allProducts, openOrders] = await Promise.all([
    prisma.order.findMany({
      where: {
        clientId,
        status: { not: "cancelled" },
        createdAt: { gte: from, lt: end },
      },
      include: {
        items: { include: { product: { select: { purchasePrice: true } } } },
      },
    }),
    prisma.order.findMany({
      where: {
        clientId,
        status: { not: "cancelled" },
        createdAt: { gte: new Date(today.getFullYear(), today.getMonth() - 5, 1) },
      },
      select: { createdAt: true, total: true },
    }),
    prisma.product.findMany({
      where: { clientId, isActive: true },
      select: { id: true, code: true, name: true, unit: true, stock: true, minStock: true },
    }),
    prisma.order.findMany({
      where: { clientId, status: { not: "cancelled" } },
      select: {
        id: true,
        invoiceNumber: true,
        customerName: true,
        createdAt: true,
        total: true,
        paidAmount: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const dailyMap = new Map<string, { orders: number; revenue: number }>();
  const productMap = new Map<string, { qty: number; revenue: number; profit: number }>();
  const paymentMap = new Map<
    string,
    { amount: number; paid: number; orders: number }
  >();

  let revenue = 0;
  let paid = 0;
  let items = 0;
  let profit = 0;

  for (const order of orders) {
    revenue += order.total;
    paid += order.paidAmount;

    const key = dayKey(order.createdAt);
    const daily = dailyMap.get(key) ?? { orders: 0, revenue: 0 };
    daily.orders += 1;
    daily.revenue += order.total;
    dailyMap.set(key, daily);

    const payment = paymentMap.get(order.paymentMethod) ?? {
      amount: 0,
      paid: 0,
      orders: 0,
    };
    payment.amount += order.total;
    payment.paid += order.paidAmount;
    payment.orders += 1;
    paymentMap.set(order.paymentMethod, payment);

    let cost = 0;
    for (const item of order.items) {
      items += item.qty;
      const purchasePrice = item.product?.purchasePrice ?? 0;
      cost += Math.round(purchasePrice * item.qty * (item.lengthM ?? 1));
      const entry = productMap.get(item.productName) ?? {
        qty: 0,
        revenue: 0,
        profit: 0,
      };
      const itemProfit =
        item.lineTotal -
        Math.round(purchasePrice * item.qty * (item.lengthM ?? 1));
      entry.qty += item.qty;
      entry.revenue += item.lineTotal;
      entry.profit += itemProfit;
      productMap.set(item.productName, entry);
    }
    profit += order.subtotal - order.discount - cost;
  }

  const daily: SalesReport["daily"] = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(from);
    date.setDate(date.getDate() + index);
    const key = dayKey(date);
    const point = dailyMap.get(key) ?? { orders: 0, revenue: 0 };
    daily.push({ key, label: dayLabel(date), ...point });
  }

  const monthlyMap = new Map<string, { orders: number; revenue: number }>();
  for (const order of monthOrders) {
    const key = monthKey(order.createdAt);
    const entry = monthlyMap.get(key) ?? { orders: 0, revenue: 0 };
    entry.orders += 1;
    entry.revenue += order.total;
    monthlyMap.set(key, entry);
  }
  const monthly: SalesReport["monthly"] = [];
  for (let index = 0; index < 6; index += 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
    const key = monthKey(date);
    const point = monthlyMap.get(key) ?? { orders: 0, revenue: 0 };
    monthly.push({ key, label: monthLabel(date), ...point });
  }

  const paymentLabels: Record<string, string> = {
    cash: "Tunai",
    transfer: "Transfer",
  };

  const receivablesAll = openOrders
    .filter((order) => order.total > order.paidAmount)
    .map((order) => ({
      id: order.id,
      invoiceNumber: order.invoiceNumber,
      customerName: order.customerName,
      createdAt: order.createdAt.toISOString(),
      total: order.total,
      paidAmount: order.paidAmount,
      due: order.total - order.paidAmount,
    }));
  const receivableTotal = receivablesAll.reduce((sum, row) => sum + row.due, 0);

  return {
    from: dayKey(from),
    to: dayKey(to),
    totals: {
      revenue,
      orders: orders.length,
      items,
      average: orders.length > 0 ? Math.round(revenue / orders.length) : 0,
      paid,
      receivable: receivableTotal,
      profit,
    },
    daily,
    monthly,
    topProducts: Array.from(productMap.entries())
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10),
    payments: Array.from(paymentMap.entries())
      .map(([method, value]) => ({
        method,
        label: paymentLabels[method] ?? method,
        ...value,
      }))
      .sort((a, b) => b.amount - a.amount),
    lowStock: allProducts
      .filter((product) => product.minStock > 0 && product.stock <= product.minStock)
      .sort((a, b) => a.stock - b.stock),
    receivables: receivablesAll.slice(0, 100),
    recent: orders
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10)
      .map((order) => ({
        id: order.id,
        invoiceNumber: order.invoiceNumber,
        createdAt: order.createdAt.toISOString(),
        customerName: order.customerName,
        paymentMethod: order.paymentMethod,
        total: order.total,
        paidAmount: order.paidAmount,
        paymentStatus: order.paymentStatus,
      })),
  };
}
