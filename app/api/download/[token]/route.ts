import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: { token: string } }
) {
  const item = await prisma.orderItem.findUnique({
    where: { downloadToken: params.token },
    include: { order: true, product: true },
  });

  if (!item || item.order.status !== "PAID") {
    return NextResponse.json(
      { error: "This download link is invalid or the order hasn't been confirmed yet." },
      { status: 404 }
    );
  }

  await prisma.orderItem.update({
    where: { id: item.id },
    data: { downloadCount: { increment: 1 } },
  });

  return NextResponse.redirect(item.product.fileUrl);
}
