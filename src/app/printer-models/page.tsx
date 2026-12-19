import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogProducts } from "@/lib/catalog-data";

export const metadata: Metadata = {
  title: "Supported Epson Printer Models",
  description: "Browse Epson L, SX, TX, and PX printer models supported by Epson Centre resetter products and guides.",
  alternates: { canonical: "/printer-models" },
};

export const dynamic = "force-dynamic";

export default async function PrinterModelsPage() {
  const products = await getCatalogProducts();
  const series = ["L", "SX", "TX", "PX"] as const;
  return <div className="page-shell"><section className="page-hero"><div className="container"><p className="eyebrow">Model directory</p><h1>Find support for your Epson printer</h1><p>Select your printer model to view its product details, compatibility information, and related reset guidance.</p><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Printer Models</span></div></div></section><section className="section"><div className="container model-directory">{series.map((key) => <section className="directory-series" key={key}><div className="directory-head"><span className="series-symbol">{key}</span><div><h2>Epson {key} Series</h2><p>Browse model-specific resetter and adjustment program information.</p></div></div><div className="directory-grid">{products.filter((product) => product.series === key).map((product) => <Link className="directory-model" href={`/${product.slug}/`} key={product.slug}><span><small>EPSON {key} SERIES</small><strong>{product.model}</strong></span><span className="arrow-circle">→</span></Link>)}</div></section>)}</div></section></div>;
}
