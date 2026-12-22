import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";
import { ROLE_DEFAULTS } from "../lib/roles";
import { auth } from "../services/auth/auth";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type SeedProduct = {
  code: string;
  name: string;
  size: string | null;
  price: number;
  stock: number;
  status: string | null;
  notes: string | null;
};

const ROOF_TYPE_RULES: [RegExp, string][] = [
  [/Atap SR Double Layer/i, "Atap SR Double Layer"],
  [/Atap SR Single Layer/i, "Atap SR Single Layer"],
  [/Spandek Polos/i, "Spandek Polos"],
  [/Spandek Pasir/i, "Spandek Pasir"],
  [/Bondek/i, "Bondek"],
  [/Baja Ringan/i, "Baja Ringan"],
  [/Reng/i, "Reng"],
  [/Nok|Nol Talang/i, "Nok"],
  [/Gypsum/i, "Gypsum"],
  [/GRC/i, "GRC"],
  [/Hollo/i, "Hollo"],
  [/Plat Sheet/i, "Plat Sheet"],
  [/Alumunium Foil/i, "Alumunium Foil"],
  [/Wiremesh/i, "Wiremesh"],
  [/Besi/i, "Besi"],
  [/Baut|Paku|Roofseal|Sealent|Compound|Kain Kasa|List plank/i, "Aksesoris"],
];

function roofTypeFor(name: string) {
  for (const [pattern, label] of ROOF_TYPE_RULES) {
    if (pattern.test(name)) return label;
  }
  return "Lainnya";
}

function brandFor(name: string) {
  const rules: [RegExp, string][] = [
    [/Atap SR/i, "SR"],
    [/PIT/i, "PIT"],
    [/Sarana Wj|\bWj\b/i, "WJ"],
    [/Bugma/i, "Bugma"],
    [/Jayaboard/i, "Jayaboard"],
    [/Yoshino/i, "Yoshino"],
    [/APlus|A Plus/i, "APlus"],
  ];
  for (const [pattern, brand] of rules) {
    if (pattern.test(name)) return brand;
  }
  return null;
}

function thicknessFor(name: string) {
  const match =
    /Tebal\s*([\d.,]+)\s*mm/i.exec(name) ?? /([\d]+[.,][\d]+)\s*mm/i.exec(name);
  return match ? `${match[1].replace(",", ".")} mm` : null;
}

function colorFor(name: string) {
  const colors = ["Putih", "Hitam", "Biru", "Pink", "Orange", "Merah", "Coklat"];
  return colors.find((color) => name.toLowerCase().includes(color.toLowerCase())) ?? null;
}

function unitFor(name: string) {
  if (/Atap|Spandek|Bondek|Gypsum|GRC|Plat Sheet|Wiremesh/i.test(name)) {
    return "lembar";
  }
  return "pcs";
}

async function main() {
  const company = await prisma.client.upsert({
    where: { slug: "sarana-group-roof" },
    create: {
      name: "PT Sarana Group Roof",
      slug: "sarana-group-roof",
      logoUrl: "/logo-sgr.png",
      taxEnabled: false,
      taxPercent: 11,
    },
    update: {
      name: "PT Sarana Group Roof",
      logoUrl: "/logo-sgr.png",
    },
  });

  const roles = new Map<string, string>();
  for (const role of ROLE_DEFAULTS) {
    const saved = await prisma.role.upsert({
      where: { clientId_name: { clientId: company.id, name: role.name } },
      create: {
        clientId: company.id,
        name: role.name,
        description: role.description,
        permissions: [...role.permissions],
      },
      update: {
        description: role.description,
        permissions: [...role.permissions],
        isActive: true,
      },
    });
    roles.set(saved.name, saved.id);
  }

  const adminEmail = process.env.ADMIN_EMAIL || "admin@saranagroup.co.id";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin12345!";
  const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingUser) {
    await auth.api.signUpEmail({
      body: {
        name: "Admin Sarana Group Roof",
        email: adminEmail,
        password: adminPassword,
      },
    });
  }

  const adminUser = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (adminUser) {
    await prisma.user.update({
      where: { id: adminUser.id },
      data: { role: "admin", clientId: company.id },
    });
    await prisma.userData.upsert({
      where: { userId: adminUser.id },
      create: {
        userId: adminUser.id,
        clientId: company.id,
        name: adminUser.name,
        email: adminUser.email,
        roleId: roles.get("Admin")!,
        isActive: true,
      },
      update: {
        clientId: company.id,
        roleId: roles.get("Admin")!,
        isActive: true,
      },
    });
  }

  const seedProducts = JSON.parse(
    await readFile(new URL("./seed-products.json", import.meta.url), "utf8"),
  ) as SeedProduct[];

  let imported = 0;
  for (const item of seedProducts) {
    await prisma.product.upsert({
      where: { clientId_code: { clientId: company.id, code: item.code } },
      create: {
        clientId: company.id,
        code: item.code,
        name: item.name,
        roofType: roofTypeFor(item.name),
        brand: brandFor(item.name),
        thickness: thicknessFor(item.name),
        color: colorFor(item.name),
        size: item.size,
        unit: unitFor(item.name),
        purchasePrice: 0,
        price: item.price,
        projectPrice: 0,
        stock: item.stock,
        minStock: 0,
        isActive: true,
      },
      update: {},
    });
    imported += 1;
  }

  const productCount = await prisma.product.count({ where: { clientId: company.id } });
  console.log(
    `Seed selesai: ${company.name}, ${roles.size} role, admin ${adminEmail}, ${productCount} produk (${imported} diproses).`,
  );
}

await main();
await prisma.$disconnect();
