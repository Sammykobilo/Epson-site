import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Payment Status", robots: { index: false, follow: false } };

export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string; order?: string }> }) {
  const { session_id: sessionId, order: orderNumber } = await searchParams;
  let confirmed = false;
  let email: string | null = null;
  if (orderNumber && process.env.DATABASE_URL) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const order = await prisma.order.findUnique({ where: { orderNumber } });
      confirmed = order?.paymentStatus === "PAID";
      email = confirmed ? order?.customerEmail ?? null : null;
    } catch (error) {
      console.error("Unable to verify external payment state:", error);
    }
  }
  if (sessionId && process.env.STRIPE_SECRET_KEY && process.env.DATABASE_URL) {
    try {
      const { getPaymentStatus } = await import("@/lib/payments");
      const { prisma } = await import("@/lib/prisma");
      const session = await getPaymentStatus(sessionId);
      const order = session.metadata?.orderId ? await prisma.order.findUnique({ where: { id: session.metadata.orderId } }) : null;
      confirmed = Boolean(session.payment_status === "paid" && order?.paymentStatus === "PAID" && order.paymentReference === session.id);
      email = confirmed ? order?.customerEmail ?? null : null;
    } catch (error) {
      console.error("Unable to verify success page payment state:", error);
    }
  }
  return <div className="page-shell"><section className="section status-section"><div className={`status-card${confirmed ? " success" : ""}`}><div className="status-icon">{confirmed ? "✓" : "…"}</div><p className="eyebrow">{confirmed ? "Payment confirmed" : "Payment status"}</p><h1>{confirmed ? "Payment Successful" : "Checking your payment"}</h1><p>{confirmed ? "Thank you for your purchase." : "We are verifying your payment with the provider. Digital products are delivered only after payment confirmation. If you have just approved a payment, refresh this page in a moment."}</p>{confirmed && email && <div className="success-email">Your program will be sent to <strong>{email}</strong>. Check your inbox and spam/junk folder for the secure download link.</div>}{!confirmed && orderNumber && <Link className="button button-red" href={`/order-success?order=${encodeURIComponent(orderNumber)}`}>Refresh payment status</Link>}<Link className="button button-red" href="/">Return to Epson Centre</Link></div></section></div>;
}
