"use client";

import Link from "next/link";
import { products, productTitle } from "@/lib/catalog";
import { removeFromCart, updateCart, useCart } from "@/lib/cart";

export function CartView() {
  const { lines } = useCart();
  const validLines = lines.filter((line) => products.some((product) => product.slug === line.slug));

  if (!validLines.length) return (
    <div className="empty-cart">
      <div className="empty-icon">▱</div>
      <h2>Your cart is empty</h2>
      <p>Find the Epson resetter that matches your printer model.</p>
      <Link className="button button-red" href="/products">Browse Epson Resetters</Link>
    </div>
  );
  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {validLines.map((line) => {
          const product = products.find((entry) => entry.slug === line.slug)!;
          return (
            <article className="cart-line" key={line.slug}>
              <div className="cart-model">Epson<br /><strong>{product.model}</strong></div>
              <div className="cart-description">
                <h2><Link href={`/${product.slug}/`}>{productTitle(product)}</Link></h2>
                <p>Digital program · Email delivery after confirmed payment</p>
                <button className="remove-link" onClick={() => removeFromCart(line.slug)}>Remove</button>
              </div>
              <label className="quantity-label">Qty
                <select value={line.quantity} onChange={(event) => updateCart(line.slug, Number(event.target.value))}>
                  {Array.from({ length: 20 }, (_, index) => index + 1).map((quantity) => <option key={quantity}>{quantity}</option>)}
                </select>
              </label>
            </article>
          );
        })}
      </div>
      <aside className="order-summary">
        <h2>Ready to continue?</h2>
        <p>Review item prices and your order total at checkout. Digital delivery is included.</p>
        <Link className="button button-red full-width" href="/checkout">Proceed to Checkout</Link>
        <Link className="continue-link" href="/products">← Continue Shopping</Link>
        <p className="secure-note">🔒 Secure payment is confirmed by the payment provider before digital delivery.</p>
      </aside>
    </div>
  );
}
