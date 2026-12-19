"use client";

import { useState } from "react";
import Link from "next/link";
import { products } from "@/lib/catalog";
import { cartTotal, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import type { PaymentProvider } from "@/lib/payments";

const providerLabels: Record<PaymentProvider, string> = {
  stripe: "Credit or debit card",
  paystack: "Paystack",
  mpesa: "M-Pesa",
  nowpayments: "Cryptocurrency (NOWPayments)",
};

export function CheckoutForm({ providers }: { providers: PaymentProvider[] }) {
  const { lines } = useCart();
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState<PaymentProvider>(providers[0] ?? "stripe");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ message: string; orderNumber: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const validLines = lines.filter((line) => products.some((product) => product.slug === line.slug));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice(null);
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, provider, phone, items: validLines }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout could not be started.");
      if (data.url) {
        window.location.assign(data.url);
      } else if (data.status === "pending" && data.orderNumber && data.message) {
        setNotice({ message: data.message, orderNumber: data.orderNumber });
        setLoading(false);
      } else {
        throw new Error("The payment provider did not return checkout details.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Checkout could not be started. Please try again.");
      setLoading(false);
    }
  }

  if (!validLines.length) return (
    <div className="empty-cart">
      <h2>Your cart is empty</h2>
      <p>Add a product before continuing to checkout.</p>
      <Link className="button button-red" href="/products">Browse Products</Link>
    </div>
  );

  return (
    <div className="checkout-grid">
      <form className="checkout-form" onSubmit={submit}>
        <h2>Contact details</h2>
        <label htmlFor="checkout-email">Email address <span>*</span></label>
        <input id="checkout-email" type="email" required autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        <p className="form-hint">Your purchased program and secure download link will be sent to this email after payment is confirmed. Please check that the address is correct.</p>
        <label htmlFor="checkout-provider">Payment method <span>*</span></label>
        <select id="checkout-provider" required value={provider} onChange={(event) => setProvider(event.target.value as PaymentProvider)} disabled={!providers.length || loading}>
          {providers.map((option) => <option key={option} value={option}>{providerLabels[option]}</option>)}
        </select>
        {provider === "mpesa" && <>
          <label htmlFor="checkout-phone">M-Pesa phone number <span>*</span></label>
          <input id="checkout-phone" type="tel" required autoComplete="tel" maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07XX XXX XXX or +2547XX XXX XXX" />
          <p className="form-hint">M-Pesa payments are charged in KES using the store&apos;s configured exchange rate.</p>
        </>}
        <label htmlFor="checkout-name">Name <small>(optional)</small></label>
        <input id="checkout-name" type="text" autoComplete="name" maxLength={120} placeholder="Your name" />
        {!providers.length && <p className="form-error" role="alert">No payment options are configured. Please try again later.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="payment-notice" role="status">{notice.message} <Link href={`/order-success?order=${encodeURIComponent(notice.orderNumber)}`}>View order status</Link></p>}
        <button className="button button-red full-width" type="submit" disabled={loading || !providers.length}>
          {loading ? "Connecting to secure checkout…" : provider === "mpesa" ? "Send M-Pesa Request" : provider === "paystack" ? "Continue to Paystack" : "Pay Now"}
        </button>
        <p className="secure-note">Payment is processed securely. Epson Centre only marks an order paid after server-side provider verification.</p>
      </form>
      <aside className="order-summary">
        <h2>Your order</h2>
        {validLines.map((line) => {
          const product = products.find((entry) => entry.slug === line.slug)!;
          return <div className="summary-row" key={line.slug}><span>Epson {product.model} × {line.quantity}</span><strong>{formatPrice((line.priceCents ?? product.priceCents ?? 1000) * line.quantity)}</strong></div>;
        })}
        <div className="summary-row total-row"><span>Total</span><strong>{formatPrice(cartTotal(validLines, products))}</strong></div>
        <p className="secure-note">If payment is not confirmed, no digital product will be delivered.</p>
      </aside>
    </div>
  );
}
