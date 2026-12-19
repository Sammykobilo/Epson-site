import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { getAvailablePaymentProviders } from "@/lib/payments";

export const metadata: Metadata = { title: "Secure Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const { cancelled } = await searchParams;
  return <div className="page-shell"><section className="page-hero compact-hero"><div className="container"><p className="eyebrow">Secure checkout</p><h1>Complete your order</h1><p>Enter the email address where you want to receive your digital product.</p></div></section><section className="section"><div className="container">{cancelled === "1" && <p className="payment-notice">Your payment was not completed. Your order has not been delivered. You can try checkout again below.</p>}<CheckoutForm providers={getAvailablePaymentProviders()} /></div></section></div>;
}
