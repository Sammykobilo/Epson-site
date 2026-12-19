import { createDownloadLinks } from "@/lib/downloads";
import { sendDigitalProductEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export async function confirmExternalPayment(input: {
  orderId: string;
  reference: string;
  provider: "paystack" | "mpesa" | "nowpayments";
  eventId: string;
  amountCents: number;
  currency: string;
}) {
  const order = await prisma.order.findUnique({ where: { id: input.orderId } });
  if (!order) throw new Error("Payment order was not found.");
  if (order.paymentReference !== input.reference) throw new Error("Payment reference did not match the order.");
  if (order.currency.toLowerCase() !== input.currency.toLowerCase() || order.totalCents !== input.amountCents) {
    throw new Error("Payment amount or currency did not match the order.");
  }

  let shouldFulfill = false;
  try {
    await prisma.$transaction(async (transaction) => {
      const currentOrder = await transaction.order.findUnique({
        where: { id: order.id },
        select: { paymentStatus: true },
      });
      if (!currentOrder || currentOrder.paymentStatus !== "PENDING") return;
      const claimed = await transaction.payment.updateMany({
        where: {
          orderId: order.id,
          reference: input.reference,
          provider: input.provider,
          status: "PENDING",
          rawEventId: null,
        },
        data: { status: "PAID", rawEventId: input.eventId },
      });
      if (!claimed.count) return;
      const markedPaid = await transaction.order.updateMany({
        where: { id: order.id, paymentStatus: "PENDING" },
        data: { paymentStatus: "PAID" },
      });
      shouldFulfill = markedPaid.count === 1;
    });
  } catch (error) {
    const claimed = await prisma.payment.findFirst({ where: { rawEventId: input.eventId } });
    if (!claimed) throw error;
  }
  if (!shouldFulfill) return false;

  try {
    const links = await createDownloadLinks(order.id);
    await sendDigitalProductEmail({
      email: order.customerEmail,
      orderNumber: order.orderNumber,
      lines: links,
      totalCents: order.totalCents,
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { fulfillmentStatus: "DELIVERED", fulfilledAt: new Date() },
    });
  } catch (deliveryError) {
    console.error("Paid order digital delivery failed:", { orderId: order.id, error: deliveryError });
    await prisma.order.update({ where: { id: order.id }, data: { fulfillmentStatus: "EMAIL_FAILED" } });
  }
  return true;
}

export async function failPendingPayment(input: {
  orderId: string;
  reference: string;
  eventId: string;
  status: "FAILED" | "CANCELLED";
}) {
  await prisma.$transaction(async (transaction) => {
    const updated = await transaction.payment.updateMany({
      where: {
        orderId: input.orderId,
        reference: input.reference,
        status: "PENDING",
        rawEventId: null,
      },
      data: { status: input.status, rawEventId: input.eventId },
    });
    if (updated.count) {
      await transaction.order.updateMany({
        where: { id: input.orderId, paymentStatus: "PENDING" },
        data: { paymentStatus: input.status },
      });
    }
  });
}
