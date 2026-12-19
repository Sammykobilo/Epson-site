import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Refund Policy", description: "Information about refund requests for Epson Centre digital products.", alternates: { canonical: "/refund-policy" } };

export default function RefundPolicyPage() {
  return <div className="page-shell"><section className="page-hero"><div className="container"><p className="eyebrow">Legal information</p><h1>Refund Policy</h1><p>How to contact Epson Centre about a digital order or refund request.</p></div></section><section className="section"><article className="container policy-content"><p>Digital products are delivered electronically after payment confirmation. Before purchasing, check the printer model on your device and review the product compatibility information.</p><h2>Requesting help</h2><p>If a product was not delivered, a download link does not work, or the file does not match the product listing, contact support promptly with your order number and checkout email. Do not send payment card details.</p><h2>Refund review</h2><p>Refund requests are reviewed individually based on the order and applicable consumer protection requirements. Nothing in this policy limits rights that cannot be excluded under applicable law. Where a payment is refunded, future download access may be revoked where technically possible.</p><h2>Contact support</h2><p>Use the <Link href="/contact">Epson Centre support form</Link> and select the order or payment topic.</p></article></section></div>;
}
