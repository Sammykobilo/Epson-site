import { NextResponse } from "next/server";
import { confirmExternalPayment, failPendingPayment } from "@/lib/payment-confirmation";
import { env } from "@/lib/env";
import { verifyNowPaymentsSignature, type JsonValue } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type NowPaymentsIpn = {
  order_id?: string;
  payment_id?: number | string;
  invoice_id?: number | string;
  payment_status?: string;
  price_amount?: number;
  price_currency?: string;
};

export async function POST(request: Request) {
  if (!env.DATABASE_URL || !env.NOWPAYMENTS_IPN_SECRET) {
    return NextResponse.json({ error: "Payment callback is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("x-nowpayments-sig");
  if (!signature) return NextResponse.json({ error: "Missing payment signature." }, { status: 400 });
  let body: NowPaymentsIpn;
  try {
    body = await request.json() as NowPaymentsIpn;
  } catch {
    return NextResponse.json({ error: "Invalid callback payload." }, { status: 400 });
  }
  if (!verifyNowPaymentsSignature(body as JsonValue, signature)) {
    console.warn("Rejected invalid NOWPayments IPN signature.");
    return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
  }
  if (!body.order_id || !body.payment_status) {
    return NextResponse.json({ error: "Incomplete payment callback." }, { status: 400 });
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { reference: body.order_id },
      include: { order: true },
    });
    if (!payment || payment.provider !== "nowpayments" || payment.order.paymentReference !== body.order_id) {
      return NextResponse.json({ error: "Payment reference was not found." }, { status: 404 });
    }

    if (body.payment_status === "finished") {
      const amountCents = typeof body.price_amount === "number" ? Math.round(body.price_amount * 100) : NaN;
      const paymentId = body.payment_id ?? body.invoice_id;
      if (!Number.isSafeInteger(amountCents) || !paymentId || body.price_currency?.toLowerCase() !== payment.currency.toLowerCase()) {
        console.error("NOWPayments IPN did not match the payment:", { orderId: payment.orderId });
        return NextResponse.json({ error: "Payment details did not match the order." }, { status: 400 });
      }
      await confirmExternalPayment({
        orderId: payment.orderId,
        reference: body.order_id,
        provider: "nowpayments",
        eventId: `nowpayments:${paymentId}:finished`,
        amountCents,
        currency: body.price_currency,
      });
    } else if (body.payment_status === "failed" || body.payment_status === "expired") {
      const paymentId = body.payment_id ?? body.invoice_id ?? body.order_id;
      await failPendingPayment({
        orderId: payment.orderId,
        reference: body.order_id,
        eventId: `nowpayments:${paymentId}:${body.payment_status}`,
        status: body.payment_status === "expired" ? "CANCELLED" : "FAILED",
      });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("NOWPayments IPN processing failed:", error);
    return NextResponse.json({ error: "Payment callback could not be processed." }, { status: 500 });
  }
}
