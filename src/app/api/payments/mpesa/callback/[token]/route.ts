import { NextResponse } from "next/server";
import { confirmExternalPayment, failPendingPayment } from "@/lib/payment-confirmation";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type MpesaCallback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: { Item?: { Name?: string; Value?: string | number }[] };
    };
  };
};

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  if (!env.DATABASE_URL) return NextResponse.json({ error: "Payment callback is not configured." }, { status: 503 });
  const { token } = await context.params;
  if (!/^[\da-f]{64}$/i.test(token)) return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });

  let callback: MpesaCallback;
  try {
    callback = await request.json() as MpesaCallback;
  } catch {
    return NextResponse.json({ error: "Invalid callback payload." }, { status: 400 });
  }
  const result = callback.Body?.stkCallback;
  if (!result || typeof result.ResultCode !== "number" || !result.CheckoutRequestID) {
    return NextResponse.json({ error: "Incomplete M-Pesa callback." }, { status: 400 });
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { reference: token },
      include: { order: true },
    });
    if (!payment || payment.provider !== "mpesa" || payment.order.paymentReference !== token) {
      return NextResponse.json({ error: "Payment reference was not found." }, { status: 404 });
    }

    if (result.ResultCode !== 0) {
      await failPendingPayment({
        orderId: payment.orderId,
        reference: token,
        eventId: `mpesa:${result.CheckoutRequestID}`,
        status: "FAILED",
      });
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback received." });
    }

    const metadata = new Map((result.CallbackMetadata?.Item ?? []).map((item) => [item.Name, item.Value]));
    const amount = Number(metadata.get("Amount"));
    const receipt = metadata.get("MpesaReceiptNumber");
    if (
      !Number.isFinite(amount) ||
      payment.providerCurrency !== "KES" ||
      payment.providerAmount === null ||
      amount !== payment.providerAmount ||
      typeof receipt !== "string" ||
      !receipt
    ) {
      console.error("M-Pesa callback did not match the payment:", { orderId: payment.orderId });
      return NextResponse.json({ error: "Payment details did not match the order." }, { status: 400 });
    }

    await confirmExternalPayment({
      orderId: payment.orderId,
      reference: token,
      provider: "mpesa",
      eventId: `mpesa:${receipt}`,
      amountCents: payment.amountCents,
      currency: payment.currency,
    });
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback received." });
  } catch (error) {
    console.error("M-Pesa payment callback processing failed:", error);
    return NextResponse.json({ error: "Payment callback could not be processed." }, { status: 500 });
  }
}
