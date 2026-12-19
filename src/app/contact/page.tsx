import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Contact Epson Centre Support", description: "Contact Epson Centre about an order, payment, download, product compatibility, or reset instructions.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return <div className="page-shell"><section className="page-hero"><div className="container"><p className="eyebrow">We’re here to help</p><h1>Epson Centre Support</h1><p>Send a message about an order, payment, download, product compatibility, or reset instructions.</p></div></section><section className="section"><div className="container contact-layout"><div className="contact-info"><p className="eyebrow">Support topics</p><h2>How can we help?</h2><div className="contact-topic"><strong>Orders &amp; payments</strong><p>Include your order number if you are contacting us about a purchase.</p></div><div className="contact-topic"><strong>Download problems</strong><p>Tell us the model and email address used at checkout. Never send payment card details.</p></div><div className="contact-topic"><strong>Product compatibility</strong><p>Check your printer&apos;s model label and include the exact model in your message.</p></div><p className="independent-note">Epson Centre is an independent website and is not affiliated with Epson Corporation.</p></div><ContactForm /></div></section></div>;
}
