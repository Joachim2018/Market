import { prisma } from "@/lib/prisma";
import { verifyFlutterwaveTransaction } from "@/lib/flutterwave";
import { sendOrderConfirmationEmail } from "@/lib/mailer";

/**
 * Verifies a Flutterwave transaction against Flutterwave's own API and,
 * if it genuinely succeeded and matches the order on file, marks the
 * order PAID and emails the buyer their download links.
 *
 * Safe to call more than once for the same transaction (from both the
 * webhook and the client's post-payment callback) - if the order is
 * already PAID it just returns the existing result.
 */
export async function completeOrder(transactionId: string | number) {
  const verification = await verifyFlutterwaveTransaction(transactionId);
  if (!verification.ok || !verification.txRef) {
    return { success: false, reason: "verification_failed" as const };
  }

  const order = await prisma.order.findUnique({
    where: { txRef: verification.txRef },
    include: { items: true },
  });
  if (!order) return { success: false, reason: "order_not_found" as const };

  if (order.status === "PAID") {
    return { success: true, order, alreadyProcessed: true };
  }

  // Guard against amount tampering: what Flutterwave actually collected
  // must match what we calculated server-side when the order was created.
  if (
    Math.round(verification.amount ?? 0) < order.totalAmount ||
    verification.currency !== order.currency
  ) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "FAILED", flwTransactionId: String(transactionId) },
    });
    return { success: false, reason: "amount_mismatch" as const };
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: "PAID",
      paidAt: new Date(),
      flwTransactionId: String(transactionId),
    },
    include: { items: true },
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  try {
    await sendOrderConfirmationEmail(
      updated.customerEmail,
      updated.txRef,
      updated.items.map((i) => ({
        name: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        currency: updated.currency,
        downloadUrl: `${siteUrl}/api/download/${i.downloadToken}`,
      }))
    );
  } catch (err) {
    // Don't fail the payment confirmation just because the email failed -
    // log it so it's visible, buyer can still use the success page links.
    console.error("Order confirmation email failed:", err);
  }

  return { success: true, order: updated, alreadyProcessed: false };
}
