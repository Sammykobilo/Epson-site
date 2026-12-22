import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AddToCartButton, ProductCard } from "@/components/storefront";
import { PrinterPhoto } from "@/components/printer-photo";
import { ResetGuide } from "@/components/reset-guide";
import { productTitle } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { getCatalogProductBySlug, getCatalogProducts } from "@/lib/catalog-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ productSlug: string }> }): Promise<Metadata> {
  const { productSlug } = await params;
  const product = await getCatalogProductBySlug(productSlug);
  if (!product) return {};
  return {
    title: `${productTitle(product)} | Epson Centre`,
    description: `Learn about the Epson ${product.model} resetter and adjustment program, compatibility, maintenance counter issues, and digital delivery.`,
    alternates: { canonical: `/${product.slug}/` },
    openGraph: { title: productTitle(product), description: product.summary, type: "website" },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ productSlug: string }> }) {
  const { productSlug } = await params;
  if (productSlug === "epson-l3115-resetter") redirect("/epson-l3315-resetter/");
  const [product, catalogProducts] = await Promise.all([
    getCatalogProductBySlug(productSlug),
    getCatalogProducts(),
  ]);
  if (!product) notFound();
  const related = catalogProducts.filter((entry) => entry.series === product.series && entry.model !== product.model).slice(0, 3);
  const title = productTitle(product);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: product.summary,
    brand: { "@type": "Brand", name: "Epson Centre" },
    offers: { "@type": "Offer", priceCurrency: "USD", price: ((product.priceCents ?? 1000) / 100).toFixed(2), availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${baseUrl}/${product.slug}/` },
  };
  return <div className="page-shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <section className="page-hero product-page-hero"><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/products">Epson Resetters</Link><span>/</span><span>Epson {product.model}</span></div><p className="eyebrow">Epson {product.series} Series · Model {product.model}</p><h1>{title}</h1><p>{product.summary} Review the exact model compatibility and instructions before purchasing.</p></div></section>
    <section className="section detail-section"><div className="container detail-layout">
      <div className="detail-content">
        <section className="detail-card overview-card"><p className="eyebrow">Product overview</p><h2>About the Epson {product.model} adjustment program</h2><p>An adjustment program is a model-specific maintenance utility that may provide functions related to printer counters and service tasks. The available functions depend on the program version and printer. This page is for the Epson {product.model} model only; verify the model label on your printer before ordering.</p><p>A counter reset changes software-maintained information; it does not physically clean or replace an ink pad. If the printer has a service or maintenance issue, assess the underlying cause and follow appropriate maintenance guidance rather than treating a reset as a repair.</p></section>
        <section className="detail-card"><h2>Epson {product.model} waste ink counter</h2><p>Inkjet printers can collect waste ink during certain printing and cleaning processes. Some models track maintenance counters and may display an alert when a threshold is reached. Symptoms and messages vary by model and do not always point to the same cause.</p><p>Before taking action, check the exact printer message, confirm that your printer is the Epson {product.model}, and consult the instructions supplied with the compatible utility.</p></section>
        <section className="detail-card"><h2>When might you need an Epson {product.model} resetter?</h2><ul className="check-list"><li>A maintenance or service message appears and has been correctly identified.</li><li>You have checked the printer model and the utility explicitly supports it.</li><li>You understand that a software counter reset does not service physical printer components.</li></ul><p>If the printer shows other errors, blinking indicators, or printing problems, diagnose those symptoms before attempting a maintenance reset.</p></section>
        <section className="detail-card"><h2>Compatibility &amp; what you receive</h2><div className="compatibility-grid"><div><small>Supported printer</small><strong>Epson {product.model}</strong></div><div><small>Printer series</small><strong>Epson {product.series} Series</strong></div><div><small>Product type</small><strong>Digital program</strong></div><div><small>Delivery</small><strong>Email after verified payment</strong></div></div><p>Product availability depends on the administrator configuring the genuine digital file for this model. Checkout will be unavailable if the file has not been configured. Never run a program unless its source and model compatibility are known to you.</p></section>
        <ResetGuide model={product.model} series={product.series} />
        <section className="detail-card"><h2>Frequently asked questions about Epson {product.model}</h2><details><summary>Is this an Epson {product.model} resetter?</summary><p>This page describes a product for the Epson {product.model}. Check your printer’s model label before purchasing.</p></details><details><summary>Does a waste ink counter reset replace the ink pad?</summary><p>No. A software counter change does not physically inspect, clean, or replace printer components.</p></details><details><summary>How will I receive the program?</summary><p>After confirmed payment, the configured digital file is delivered by a time-limited email download link. The link has a limited number of downloads.</p></details></section>
      </div>
      <aside className="purchase-panel"><PrinterPhoto model={product.model} series={product.series} variant="detail" /><span className="product-series">EPSON {product.series} SERIES</span><h2>{title}</h2><p>{product.summary}</p><div className="purchase-price">{formatPrice(product.priceCents ?? 1000)} <small>USD</small></div>{product.available ? <div className="purchase-actions"><AddToCartButton slug={product.slug} priceCents={product.priceCents} buy /><AddToCartButton slug={product.slug} priceCents={product.priceCents} /></div> : <div className="file-unavailable">Digital file not configured yet. This product is unavailable for checkout.</div>}<div className="purchase-includes"><p>✓ Model-specific product listing</p><p>✓ Digital delivery after payment confirmation</p><p>✓ Secure temporary download link</p></div><Link className="support-text-link" href="/contact">Questions about compatibility? Contact support →</Link><div className="independent-box">Epson Centre is independent and is not affiliated with Epson Corporation.</div></aside>
    </div></section>
    {related.length > 0 && <section className="section related-section"><div className="container"><div className="section-heading"><div><p className="eyebrow">Related products</p><h2>More Epson {product.series} Series resetters</h2></div><Link className="text-link" href="/products">View all →</Link></div><div className="product-grid">{related.map((item) => <ProductCard product={item} key={item.slug} />)}</div></div></section>}
  </div>;
}
