import Stripe from "stripe";
import { NextResponse } from "next/server";
import { sendDigitalProductEmail } from "@/lib/email";
import { createDownloadLinks } from "@/lib/downloads";
import { prisma } from "@/lib/prisma";
import { verifyPayment } from "@/lib/payments";
import { env } from "@/lib/env";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || !env.STRIPE_WEBHOOK_SECRET || !env.DATABASE_URL) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  let event: Stripe.Event;
  try {
    event = verifyPayment(await request.text(), signature, env.STRIPE_WEBHOOK_SECRET) as Stripe.Event;
  } catch (error) {
    console.warn("Rejected invalid payment webhook signature:", error);
    return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
  }
  const successfulTypes = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);
  const failedTypes = new Set(["checkout.session.async_payment_failed", "checkout.session.expired"]);
  if (!successfulTypes.has(event.type) && !failedTypes.has(event.type)) return NextResponse.json({ received: true });

  const session = event.data.object as Stripe.Checkout.Session;
  if (!session.id) return NextResponse.json({ received: true });
  const orderId = session.metadata?.orderId ?? session.client_reference_id;
  if (!orderId) return NextResponse.json({ error: "Missing order reference." }, { status: 400 });

  try {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.paymentReference !== session.id) {
      console.error("Payment reference does not match order:", { orderId });
      return NextResponse.json({ error: "Payment reference did not match the order." }, { status: 400 });
    }

    if (failedTypes.has(event.type)) {
      await prisma.$transaction(async (transaction) => {
        const eventAlreadyStored = await transaction.payment.findUnique({ where: { rawEventId: event.id } });
        if (eventAlreadyStored) return;
        const pending = await transaction.order.updateMany({
          where: { id: order.id, paymentStatus: "PENDING" },
          data: { paymentStatus: event.type === "checkout.session.expired" ? "CANCELLED" : "FAILED" },
        });
        if (pending.count) {
          await transaction.payment.updateMany({
            where: { orderId: order.id, reference: session.id, status: "PENDING", rawEventId: null },
            data: { status: event.type === "checkout.session.expired" ? "CANCELLED" : "FAILED", rawEventId: event.id },
          });
        }
      });
      return NextResponse.json({ received: true });
    }

    if (session.payment_status !== "paid") return NextResponse.json({ received: true });
    if (order.currency.toLowerCase() !== session.currency || order.totalCents !== session.amount_total) {
      console.error("Payment details do not match order:", { orderId });
      return NextResponse.json({ error: "Payment details did not match the order." }, { status: 400 });
    }

    let shouldFulfill = false;
    try {
      await prisma.$transaction(async (transaction) => {
        const currentOrder = await transaction.order.findUnique({
          where: { id: order.id },
          select: { paymentStatus: true },
        });
        if (!currentOrder || currentOrder.paymentStatus !== "PENDING") return;
        const claimedEvent = await transaction.payment.updateMany({
          where: { orderId: order.id, reference: session.id, rawEventId: null, status: "PENDING" },
          data: { status: "PAID", rawEventId: event.id },
        });
        if (claimedEvent.count === 0) return;
        const markedPaid = await transaction.order.updateMany({
          where: { id: order.id, paymentStatus: "PENDING" },
          data: { paymentStatus: "PAID" },
        });
        shouldFulfill = markedPaid.count === 1;
      });
    } catch (error) {
      const claimed = await prisma.payment.findFirst({ where: { rawEventId: event.id } });
      if (!claimed) throw error;
    }
    if (!shouldFulfill) return NextResponse.json({ received: true, duplicate: true });

    try {
      const links = await createDownloadLinks(order.id);
      await sendDigitalProductEmail({
        email: order.customerEmail,
        orderNumber: order.orderNumber,
        lines: links,
        totalCents: order.totalCents,
      });
      await prisma.order.update({ where: { id: order.id }, data: { fulfillmentStatus: "DELIVERED", fulfilledAt: new Date() } });
    } catch (deliveryError) {
      console.error("Paid order digital delivery failed:", { orderId, error: deliveryError });
      await prisma.order.update({ where: { id: order.id }, data: { fulfillmentStatus: "EMAIL_FAILED" } });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook order processing failed:", error);
    return NextResponse.json({ error: "Payment confirmation could not be processed." }, { status: 500 });
  }
}
