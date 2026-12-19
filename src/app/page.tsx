import Link from "next/link";
import { products } from "@/lib/catalog";
import { getCatalogProducts } from "@/lib/catalog-data";
import { ProductCard, ProductSearch } from "@/components/storefront";
import { FaqList } from "@/components/faq-list";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const popularModels = ["L3110", "L3150", "L3111", "L380", "L385", "L485", "TX550W", "SX510W"];
const guides = [
  ["How to Reset Epson L3110 Printer", "A careful walkthrough for understanding common L3110 maintenance messages and resetter compatibility.", "/blog/how-to-reset-epson-l3110/"],
  ["Epson L3150 Adjustment Program Guide", "Learn what the L3150 adjustment program is designed for and what to check before use.", "/blog/epson-l3150-adjustment-program-guide/"],
  ["Epson Waste Ink Pad Counter Explained", "Understand the difference between a counter reset and physically servicing an ink pad.", "/blog/epson-waste-ink-pad-counter-explained/"],
];

export const dynamic = "force-dynamic";

export default async function Home() {
  const catalogProducts = await getCatalogProducts();
  const featured = popularModels.map((model) => catalogProducts.find((product) => product.model === model)).filter((item): item is (typeof products)[number] => !!item);
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Epson Centre",
      url: siteUrl,
      description: "Independent Epson printer support and digital product store.",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Epson Centre",
      url: siteUrl,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/products?search={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
  return (
    <>
      {structuredData.map((schema) => <script key={schema["@type"]} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />)}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Epson Resetter &amp; Adjustment Programs</p>
            <h1>Find the right program for your Epson printer.</h1>
            <p className="hero-intro">Straightforward model-specific resetter information, helpful printer guides, and digital programs for supported Epson models.</p>
            <div className="hero-actions"><Link className="button button-red" href="/products">Browse Epson Resetters</Link><Link className="button button-white" href="/printer-models">Find My Printer <span>→</span></Link></div>
            <p className="hero-footnote">Independent printer support · Clear compatibility · Digital delivery</p>
          </div>
          <div className="hero-art" aria-label="Illustration of a desktop printer">
            <div className="hero-paper"><span /><span /><span /></div><div className="hero-printer"><div className="printer-top"><i /><b /></div><div className="printer-body"><span className="printer-brand">EC</span><span className="printer-status" /><span className="printer-slot" /></div><div className="printer-tray" /></div>
            <div className="hero-model-note"><span className="status-dot" /> Find by printer model <strong>L3110 · L3150 · more</strong></div>
          </div>
        </div>
      </section>

      <section className="search-section"><div className="container search-panel"><div><p className="eyebrow">Start with your model</p><h2>Which Epson printer do you have?</h2><p>Search a model number to find its resetter and related guides.</p></div><ProductSearch products={catalogProducts} /></div></section>

      <section className="section section-products"><div className="container"><div className="section-heading"><div><p className="eyebrow">Popular resetters</p><h2>Find a program for your printer</h2><p>Model-specific digital products, with compatibility details and support guidance.</p></div><Link className="text-link" href="/products">View all resetters <span>→</span></Link></div><div className="product-grid">{featured.slice(0, 6).map((product) => <ProductCard key={product.slug} product={product} />)}</div></div></section>

      <section className="section why-section"><div className="container"><div className="section-heading centered"><p className="eyebrow">Why Epson Centre</p><h2>Support that starts with your printer model</h2></div><div className="benefit-grid"><article><span className="benefit-icon">⌕</span><h3>Easy to find</h3><p>Search by model to quickly locate the relevant Epson adjustment program and guides.</p></article><article><span className="benefit-icon">✓</span><h3>Clear information</h3><p>Understand what the tool covers, how to check compatibility, and what a counter reset does.</p></article><article><span className="benefit-icon">⇩</span><h3>Digital delivery</h3><p>After verified payment, receive your digital purchase by email with a secure download link.</p></article><article><span className="benefit-icon">▤</span><h3>Helpful printer guides</h3><p>Read practical maintenance and troubleshooting information before deciding what to do.</p></article></div></div></section>

      <section className="section how-section"><div className="container how-grid"><div className="how-intro"><p className="eyebrow">How it works</p><h2>Four simple steps to get started</h2><p>Find the product for your exact printer. Check model compatibility before purchasing.</p><Link className="text-link" href="/how-to-reset-epson-printers">Read our reset guides →</Link></div><ol className="steps"><li><span>01</span><div><h3>Find your printer</h3><p>Search by Epson model number.</p></div></li><li><span>02</span><div><h3>Choose the program</h3><p>Review its compatibility and product details.</p></div></li><li><span>03</span><div><h3>Pay securely</h3><p>Complete checkout through our payment provider.</p></div></li><li><span>04</span><div><h3>Receive by email</h3><p>Verified orders get a secure digital download link.</p></div></li></ol></div></section>

      <section className="section models-section"><div className="container"><div className="section-heading"><div><p className="eyebrow">Printer models</p><h2>Browse supported Epson printers</h2></div><Link className="text-link" href="/printer-models">Browse model directory →</Link></div><div className="model-grid">{["Epson L Series", "Epson SX Series", "Epson TX Series", "Epson PX Series"].map((series) => { const seriesKey = series.split(" ")[1] as (typeof products)[number]["series"]; const list = catalogProducts.filter((product) => product.series === seriesKey); return <article className="series-card" key={series}><div className="series-heading"><h3>{series}</h3><span>{list.length} models</span></div><div className="series-models">{list.map((product) => <Link href={`/${product.slug}/`} key={product.model}>{product.model}<span>→</span></Link>)}</div></article>; })}</div></div></section>

      <section className="section guides-section"><div className="container"><div className="section-heading"><div><p className="eyebrow">Printer support blog</p><h2>Guides for Epson printer owners</h2><p>Original, practical information to help you understand maintenance and reset questions.</p></div><Link className="text-link" href="/blog">Visit the blog →</Link></div><div className="guide-grid">{guides.map(([title, description, href], index) => <article className="guide-card" key={title}><span className="guide-number">0{index + 1}</span><p className="guide-category">EPSON PRINTER GUIDE</p><h3><Link href={href}>{title}</Link></h3><p>{description}</p><Link className="text-link" href={href}>Read guide →</Link></article>)}</div></div></section>

      <section className="section faq-section"><div className="container faq-home-grid"><div><p className="eyebrow">Need help?</p><h2>Frequently asked questions</h2><p>Find answers about resetters, compatibility, payment, and digital delivery.</p><Link className="text-link" href="/faq">See all FAQs →</Link></div><FaqList /></div></section>

      <section className="final-cta"><div className="container final-cta-inner"><div><p className="eyebrow">Find your Epson program</p><h2>Ready to find the right resetter?</h2><p>Search by model and explore supported Epson adjustment programs.</p></div><Link className="button button-red" href="/products">Browse Epson Resetters <span>→</span></Link></div></section>
    </>
  );
}
