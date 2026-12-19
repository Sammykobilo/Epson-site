import type { Metadata } from "next";
import Link from "next/link";
import { FilterableProducts } from "@/components/filterable-products";
import { getCatalogProducts } from "@/lib/catalog-data";

export const metadata: Metadata = {
  title: "Epson Resetter Programs",
  description: "Browse Epson resetter and adjustment programs by printer model or series. Check product compatibility and find relevant support.",
  alternates: { canonical: "/products" },
};

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const { search = "" } = await searchParams;
  const products = await getCatalogProducts();
  return (
    <div className="page-shell">
      <section className="page-hero"><div className="container"><p className="eyebrow">Epson resetters</p><h1>Epson Resetter &amp; Adjustment Programs</h1><p>Browse digital programs for supported Epson printer models. Confirm your exact model and review the product information before purchasing.</p><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Epson Resetters</span></div></div></section>
      <section className="section"><div className="container"><FilterableProducts initialSearch={search} products={products} /></div></section>
    </div>
  );
}
