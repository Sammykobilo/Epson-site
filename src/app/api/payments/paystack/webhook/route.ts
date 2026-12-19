import { NextResponse } from "next/server";
import { confirmExternalPayment } from "@/lib/payment-confirmation";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { verifyPaystackTransaction, verifyPaystackWebhookSignature } from "@/lib/payments";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  if (!env.DATABASE_URL || !env.PAYSTACK_SECRET_KEY) {
    return NextResponse.json({ error: "Payment callback is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("x-paystack-signature");
  if (!signature) return NextResponse.json({ error: "Missing payment signature." }, { status: 400 });
  const rawBody = await request.text();
  if (!verifyPaystackWebhookSignature(rawBody, signature, env.PAYSTACK_SECRET_KEY)) {
    console.warn("Rejected invalid Paystack webhook signature.");
    return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid callback payload." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.event !== "string") {
    return NextResponse.json({ error: "Incomplete payment callback." }, { status: 400 });
  }
  if (body.event !== "charge.success") return NextResponse.json({ received: true });

  const data = body.data;
  if (
    !isRecord(data) ||
    typeof data.id !== "number" ||
    !Number.isSafeInteger(data.id) ||
    typeof data.reference !== "string" ||
    !data.reference ||
    typeof data.amount !== "number" ||
    !Number.isSafeInteger(data.amount) ||
    typeof data.currency !== "string"
  ) {
    return NextResponse.json({ error: "Incomplete payment callback." }, { status: 400 });
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { reference: data.reference },
      include: { order: true },
    });
    if (!payment || payment.provider !== "paystack" || payment.order.paymentReference !== data.reference) {
      return NextResponse.json({ error: "Payment reference was not found." }, { status: 404 });
    }

    if (
      data.amount !== payment.amountCents ||
      data.currency.toLowerCase() !== payment.currency.toLowerCase()
    ) {
      console.error("Paystack webhook did not match the payment:", { orderId: payment.orderId });
      return NextResponse.json({ error: "Payment details did not match the order." }, { status: 400 });
    }

    const transaction = await verifyPaystackTransaction(data.reference);
    if (
      transaction.status !== "success" ||
      transaction.id !== data.id ||
      transaction.reference !== data.reference ||
      transaction.amount !== payment.amountCents ||
      transaction.currency.toLowerCase() !== payment.currency.toLowerCase()
    ) {
      console.error("Paystack verification did not match the payment:", { orderId: payment.orderId });
      return NextResponse.json({ error: "Payment details did not match the order." }, { status: 400 });
    }

    await confirmExternalPayment({
      orderId: payment.orderId,
      reference: data.reference,
      provider: "paystack",
      eventId: `paystack:${transaction.id}:success`,
      amountCents: transaction.amount,
      currency: transaction.currency,
    });
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paystack webhook processing failed:", error);
    return NextResponse.json({ error: "Payment callback could not be processed." }, { status: 500 });
  }
}
