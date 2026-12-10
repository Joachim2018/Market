import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/requireAdmin";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, description, price, currency, monogram, fileUrl, active, sortOrder } = body;

  const product = await prisma.product.update({
    where: { id: params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: Math.round(Number(price)) }),
      ...(currency !== undefined && { currency }),
      ...(monogram !== undefined && { monogram: String(monogram).toUpperCase().slice(0, 2) }),
      ...(fileUrl !== undefined && { fileUrl }),
      ...(active !== undefined && { active }),
      ...(sortOrder !== undefined && { sortOrder }),
    },
  });

  return NextResponse.json({ product });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Soft-delete: keep the row (past orders reference it) but hide it from the shop.
  const product = await prisma.product.update({
    where: { id: params.id },
    data: { active: false },
  });

  return NextResponse.json({ product });
}
