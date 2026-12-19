import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Shopping Cart", robots: { index: false, follow: false } };

export default function CartPage() {
  return <div className="page-shell"><section className="page-hero compact-hero"><div className="container"><p className="eyebrow">Your order</p><h1>Shopping cart</h1><p>Review the printer models and quantities before checkout.</p></div></section><section className="section"><div className="container"><CartView /></div></section></div>;
}
