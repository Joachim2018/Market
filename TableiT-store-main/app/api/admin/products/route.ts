import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/requireAdmin";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  if (!isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const products = await prisma.product.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  if (!isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, description, price, currency, monogram, fileUrl, active } = body;

  if (!name || !description || !fileUrl || typeof price !== "number" || price <= 0) {
    return NextResponse.json({ error: "Name, description, a positive price, and a file URL are required" }, { status: 400 });
  }

  let slug = slugify(name);
  const existing = await prisma.product.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const highestSort = await prisma.product.aggregate({ _max: { sortOrder: true } });

  const product = await prisma.product.create({
    data: {
      name,
      slug,
      description,
      price: Math.round(price),
      currency: currency || "NGN",
      monogram: (monogram || name.slice(0, 2)).toUpperCase().slice(0, 2),
      fileUrl,
      active: active ?? true,
      sortOrder: (highestSort._max.sortOrder ?? 0) + 1,
    },
  });

  return NextResponse.json({ product });
}
