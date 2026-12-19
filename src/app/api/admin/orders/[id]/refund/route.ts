import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getPaymentStatus, refundPayment } from "@/lib/payments";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: { payments: { select: { provider: true, reference: true } } },
    });
    if (!order || order.paymentStatus !== "PAID" || !order.paymentReference) {
      return NextResponse.json({ error: "Only paid orders can be refunded." }, { status: 409 });
    }
    const stripePayment = order.payments.find(
      (payment) => payment.provider === "stripe" && payment.reference === order.paymentReference,
    );
    if (!stripePayment) {
      return NextResponse.json({ error: "Refunds for this payment method must be initiated through the provider. Contact support to revoke access after the refund is confirmed." }, { status: 409 });
    }
    const session = await getPaymentStatus(stripePayment.reference);
    const paymentIntent = session.payment_intent;
    const paymentIntentId = typeof paymentIntent === "string" ? paymentIntent : paymentIntent?.id;
    if (!paymentIntentId) return NextResponse.json({ error: "The payment provider did not return a refundable payment." }, { status: 409 });
    await refundPayment(paymentIntentId, `epson-centre-refund-${order.id}`);
    await prisma.$transaction([
      prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "REFUNDED", fulfillmentStatus: "REVOKED" } }),
      prisma.payment.updateMany({ where: { orderId: order.id }, data: { status: "REFUNDED" } }),
      prisma.download.updateMany({ where: { orderId: order.id }, data: { deliveryStatus: "REVOKED" } }),
    ]);
    return NextResponse.json({ message: "Refund submitted and future download access revoked." });
  } catch (error) {
    console.error("Admin refund failed:", error);
    return NextResponse.json({ error: "Could not complete the refund. Check the payment provider and order status." }, { status: 500 });
  }
}
