import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/blog-content";
import { products } from "@/lib/catalog";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getBlogPostBySlug(slug);
  return article ? {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
    alternates: { canonical: `/blog/${article.slug}/` },
    keywords: article.keywords,
    openGraph: { type: "article", title: article.seoTitle || article.title, description: article.seoDescription || article.excerpt },
  } : {};
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getBlogPostBySlug(slug);
  if (!article) notFound();
  const relatedProducts = article.relatedProductSlugs.map((productSlug) => products.find((product) => product.slug === productSlug)).filter((product) => product !== undefined);
  if (relatedProducts.length === 0 && article.model) {
    const fallback = products.find((product) => product.model === article.model);
    if (fallback) relatedProducts.push(fallback);
  }
  const primaryProduct = relatedProducts[0];
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: article.title, description: article.excerpt, keywords: article.keywords, datePublished: article.publishedAt?.toISOString(), mainEntityOfPage: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/blog/${article.slug}/`, publisher: { "@type": "Organization", name: "Epson Centre" } };
  const sections = article.sections ?? article.content.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean);
  return <div className="page-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /><section className="page-hero"><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/blog">Blog</Link><span>/</span><span>Printer guide</span></div><p className="eyebrow">Epson printer support guide</p><h1>{article.title}</h1><p>{article.excerpt}</p></div></section><section className="section article-layout"><article className="article-body"><div className="notice-box">This original guide provides general information, not model-specific service instructions. Follow the instructions supplied with your exact printer and program version.</div>{article.featuredImage && <Image className="article-featured-image" src={article.featuredImage} alt="" width={1200} height={630} priority />}{article.sections ? article.sections.map(([heading, text]) => <section key={heading}><h2>{heading}</h2><p>{text}</p></section>) : sections.map((text, index) => <p key={index}>{text}</p>)}<h2>Frequently asked questions</h2><details><summary>Can I use a resetter for another similar Epson model?</summary><p>Do not assume that similar model numbers share compatibility. Check the utility documentation and product listing for your exact model.</p></details><details><summary>Will resetting a counter repair the waste ink pad?</summary><p>No. A counter reset does not physically repair or replace any printer component.</p></details>{primaryProduct && <div className="article-cta"><p className="eyebrow">Model-specific program</p><h2>Looking for an Epson {primaryProduct.model} resetter?</h2><p>Review compatibility, product details, and delivery information for the Epson {primaryProduct.model} adjustment program.</p><Link className="button button-red" href={`/${primaryProduct.slug}/`}>View Epson {primaryProduct.model} Resetter — $10.00</Link></div>}<p><Link className="text-link" href="/blog">← Back to all printer guides</Link></p></article><aside className="article-sidebar"><p className="eyebrow">Related printer models</p>{relatedProducts.length ? relatedProducts.map((product) => <div key={product.slug}><h2>Epson {product.model}</h2><p>View the model-specific product page and compatibility notes.</p><Link className="button button-outline full-width" href={`/${product.slug}/`}>View product</Link></div>) : <p>Browse printer models for product compatibility details.</p>}<hr /><p><Link href="/printer-models">Browse all printer models →</Link></p></aside></section></div>;
}
