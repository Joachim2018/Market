import { NextResponse } from "next/server";
import { completeOrder } from "@/lib/completeOrder";

export async function POST(req: Request) {
  const { transactionId } = await req.json();
  if (!transactionId) {
    return NextResponse.json({ error: "transactionId is required" }, { status: 400 });
  }

  const result = await completeOrder(transactionId);
  if (!result.success || !result.order) {
    return NextResponse.json(
      { error: "We couldn't confirm this payment. If you were charged, contact support with your reference." },
      { status: 402 }
    );
  }

  return NextResponse.json({
    txRef: result.order.txRef,
    items: result.order.items.map((i) => ({
      name: i.productName,
      quantity: i.quantity,
      downloadUrl: `/api/download/${i.downloadToken}`,
    })),
  });
}
