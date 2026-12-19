import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { createDownloadLinks } from "@/lib/downloads";
import { sendDigitalProductEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  try {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order || order.paymentStatus !== "PAID" || order.fulfillmentStatus === "REVOKED") {
      return NextResponse.json({ error: "Only paid, non-revoked orders can be resent." }, { status: 409 });
    }
    const downloads = await createDownloadLinks(order.id, true);
    await sendDigitalProductEmail({ email: order.customerEmail, orderNumber: order.orderNumber, lines: downloads, totalCents: order.totalCents });
    await prisma.order.update({ where: { id: order.id }, data: { fulfillmentStatus: "DELIVERED", fulfilledAt: new Date() } });
    return NextResponse.json({ message: "Delivery email resent with secure download links." });
  } catch (error) {
    console.error("Admin resend delivery failed:", error);
    return NextResponse.json({ error: "Could not resend the delivery email." }, { status: 500 });
  }
}
