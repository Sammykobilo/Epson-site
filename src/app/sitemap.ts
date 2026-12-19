import type { MetadataRoute } from "next";
import { products } from "@/lib/catalog";
import { getBlogPosts } from "@/lib/blog-content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const blogPosts = await getBlogPosts();
  const pages = [
    "", "/products", "/printer-models", "/how-to-reset-epson-printers", "/blog", "/faq",
    "/contact", "/about", "/privacy", "/terms", "/refund-policy", "/digital-delivery", "/disclaimer",
  ];
  return [
    ...pages.map((page) => ({ url: `${base}${page}`, changeFrequency: "weekly" as const, priority: page ? 0.7 : 1 })),
    ...products.map((product) => ({ url: `${base}/${product.slug}/`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...blogPosts.map((post) => ({ url: `${base}/blog/${post.slug}/`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
