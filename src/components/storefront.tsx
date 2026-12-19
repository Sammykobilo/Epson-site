"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { guideSlugs, products, productTitle } from "@/lib/catalog";
import { addToCart, buyNow, useCart } from "@/lib/cart";
import { PrinterPicture } from "./printer-picture";

export function Header() {
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="topline">Independent Epson printer support and digital programs</div>
      <div className="container nav-row">
        <Link className="brand" href="/" aria-label="Epson Centre home">
          <span className="brand-mark">EC</span>
          <span>Epson Centre</span>
        </Link>
        <nav className={menuOpen ? "main-nav open" : "main-nav"} aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/products">Epson Resetters</Link>
          <Link href="/printer-models">Printer Models</Link>
          <Link href="/how-to-reset-epson-printers">How to Reset</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="nav-actions">
          <Link className="icon-link search-link" href="/products" aria-label="Search products">⌕</Link>
          <Link className="cart-link" href="/cart" aria-label={`Shopping cart, ${count} items`}>
            Cart <span>{count}</span>
          </Link>
          <button className="menu-toggle" type="button" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </div>
      </div>
    </header>
  );
}

export function ProductSearch({ compact = false, products: searchedProducts = products }: { compact?: boolean; products?: typeof products }) {
  const [query, setQuery] = useState("");
  const clean = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!clean) return [];
    return searchedProducts.filter((product) => {
      const haystack = `${product.model} ${product.series} ${productTitle(product)} ${product.summary}`.toLowerCase();
      return haystack.includes(clean);
    }).slice(0, 8);
  }, [clean, searchedProducts]);
  const matchingGuides = useMemo(() => {
    if (!clean) return [];
    const guides = [
      { slug: guideSlugs[0], title: "How to Reset Epson L3110 Printer", terms: "l3110 3110 reset guide" },
      { slug: guideSlugs[1], title: "Epson L3150 Adjustment Program Guide", terms: "l3150 3150 adjustment program guide" },
      { slug: guideSlugs[2], title: "Epson Waste Ink Pad Counter Explained", terms: "waste ink pad counter maintenance" },
    ];
    return guides.filter((guide) => `${guide.title} ${guide.terms}`.toLowerCase().includes(clean));
  }, [clean]);

  return (
    <div className={`search-box${compact ? " compact" : ""}`}>
      <label htmlFor={compact ? "site-search" : "model-search"}>Find your Epson printer</label>
      <div className="search-control">
        <span aria-hidden="true">⌕</span>
        <input
          id={compact ? "site-search" : "model-search"}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search your Epson printer model..."
          autoComplete="off"
        />
        {query && <button type="button" className="clear-search" onClick={() => setQuery("")}>Clear</button>}
      </div>
      {clean && (
        <div className="search-results" role="region" aria-live="polite" aria-label="Search results">
          {results.map((product) => (
            <Link href={`/${product.slug}/`} key={product.slug} className="search-result" onClick={() => setQuery("")}>
              <span><strong>Epson {product.model}</strong><small>Resetter & adjustment program</small></span>
              <span className="result-price">View details →</span>
            </Link>
          ))}
          {matchingGuides.map((guide) => (
            <Link href={`/blog/${guide.slug}/`} key={guide.slug} className="search-result" onClick={() => setQuery("")}>
              <span><strong>{guide.title}</strong><small>Epson printer support guide</small></span>
              <span className="result-price">Guide →</span>
            </Link>
          ))}
          {!results.length && !matchingGuides.length && <p className="no-results">No matching model or guide found. Try L3110, L3150, or TX550W.</p>}
          {clean.length > 0 && (
            <Link className="all-results" href={`/products?search=${encodeURIComponent(query)}`}>Browse all resetters →</Link>
          )}
        </div>
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: (typeof products)[number] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  return (
    <article className="product-card">
      <Link className="printer-visual" href={`/${product.slug}/`} aria-label={`View Epson ${product.model} resetter`}>
        <PrinterPicture model={product.model} series={product.series} />
        <span className="image-note">Illustration</span>
      </Link>
      <div className="product-card-content">
        <span className="product-series">Epson {product.series} Series</span>
        <h3><Link href={`/${product.slug}/`}>{productTitle(product)}</Link></h3>
        <p>{product.summary}</p>
        <div className="card-purchase">
          <Link className="details-link" href={`/${product.slug}/`}>Details &amp; pricing →</Link>
        </div>
        <div className="product-actions">
          {product.available === false ? <button className="button button-outline" disabled title="An administrator must upload the product ZIP before checkout is available">Unavailable</button> : <button className="button button-outline" onClick={() => { addToCart(product.slug, product.priceCents ?? 1000); setMessage("Added to cart."); }}>Add to Cart</button>}
          {product.available === false ? <Link className="button button-red" href={`/${product.slug}/`}>Product Details</Link> : <button className="button button-red" onClick={() => { buyNow(product.slug, product.priceCents ?? 1000); router.push("/checkout"); }}>Buy Now</button>}
        </div>
        <span className="sr-only" aria-live="polite">{message}</span>
      </div>
    </article>
  );
}

export function AddToCartButton({ slug, priceCents = 1000, buy = false }: { slug: string; priceCents?: number; buy?: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  if (buy) {
    return <button className="button button-red" onClick={() => { buyNow(slug, priceCents); router.push("/checkout"); }}>Buy Now</button>;
  }
  return (
    <>
      <button className="button button-outline" onClick={() => { addToCart(slug, priceCents); setMessage("Added to cart."); }}>Add to Cart</button>
      <span className="sr-only" aria-live="polite">{message}</span>
    </>
  );
}
