import { NextResponse } from "next/server";
import { completeOrder } from "@/lib/completeOrder";

// Flutterwave dashboard -> Settings -> Webhooks: set this endpoint's URL
// (https://yourdomain.com/api/webhook/flutterwave) and a "secret hash"
// string that matches FLW_SECRET_HASH below. Flutterwave echoes that
// string back in the `verif-hash` header on every call so we can confirm
// the request genuinely came from them.
export async function POST(req: Request) {
  const signature = req.headers.get("verif-hash");
  const expected = process.env.FLW_SECRET_HASH;

  if (!expected || !signature || signature !== expected) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = await req.json();
  const transactionId = payload?.data?.id;

  if (!transactionId) {
    return NextResponse.json({ received: true });
  }

  await completeOrder(transactionId);

  return NextResponse.json({ received: true });
}
