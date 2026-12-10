import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface Body {
  email: string;
  name?: string;
  items: { productId: string; quantity: number }[];
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  const body: Body = await req.json();

  if (!body?.email || !isValidEmail(body.email)) {
    return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const productIds = body.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, active: true },
  });

  if (products.length === 0) {
    return NextResponse.json({ error: "No valid items in cart" }, { status: 400 });
  }

  // Recompute everything from the DB - never trust prices/quantities from the client.
  let totalAmount = 0;
  const currency = products[0].currency;
  const orderItemsData = body.items
    .map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) return null;
      const quantity = Math.max(1, Math.min(20, Math.floor(line.quantity) || 1));
      totalAmount += product.price * quantity;
      return {
        productId: product.id,
        productName: product.name,
        quantity,
        unitPrice: product.price,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (orderItemsData.length === 0) {
    return NextResponse.json({ error: "No valid items in cart" }, { status: 400 });
  }

  const txRef = `tableit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const order = await prisma.order.create({
    data: {
      txRef,
      customerEmail: body.email,
      customerName: body.name?.slice(0, 120),
      totalAmount,
      currency,
      status: "PENDING",
      items: { create: orderItemsData },
    },
  });

  return NextResponse.json({
    txRef: order.txRef,
    amount: order.totalAmount,
    currency: order.currency,
  });
}
