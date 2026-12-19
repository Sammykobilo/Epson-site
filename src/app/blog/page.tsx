import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getBlogPosts } from "@/lib/blog-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Epson Printer Guides & Troubleshooting",
  description: "Read original Epson printer reset, waste ink counter, and adjustment program guides.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const articles = await getBlogPosts();
  return <div className="page-shell"><section className="page-hero"><div className="container"><p className="eyebrow">Epson Centre blog</p><h1>Epson printer guides and troubleshooting</h1><p>Original, practical information for understanding printer maintenance, resetters, and model-specific adjustment programs.</p></div></section><section className="section"><div className="container blog-grid">{articles.map((article, index) => <article className="guide-card blog-card" key={article.slug}>{article.featuredImage && <Image className="blog-featured-image" src={article.featuredImage} alt="" width={1200} height={630} />}<span className="guide-number">{String(index + 1).padStart(2, "0")}</span><p className="guide-category">{article.relatedProductSlugs.length ? "Model guide" : "Printer maintenance"}</p><h2><Link href={`/blog/${article.slug}/`}>{article.title}</Link></h2><p>{article.excerpt}</p><Link className="text-link" href={`/blog/${article.slug}/`}>Read guide →</Link></article>)}</div></section></div>;
}
