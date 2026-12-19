"use client";

import { useMemo, useState } from "react";
import { products as starterProducts, type Product } from "@/lib/catalog";
import { ProductCard } from "./storefront";

export function FilterableProducts({ initialSearch = "", products = starterProducts }: { initialSearch?: string; products?: Product[] }) {
  const [query, setQuery] = useState(initialSearch);
  const [series, setSeries] = useState("All");
  const [sort, setSort] = useState("model");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) =>
      (series === "All" || product.series === series) &&
      (!q || `${product.model} epson ${product.series} resetter adjustment program ${product.summary}`.toLowerCase().includes(q)),
    ).sort((a, b) => sort === "series" ? a.series.localeCompare(b.series) || a.model.localeCompare(b.model) : a.model.localeCompare(b.model, undefined, { numeric: true }));
  }, [products, query, series, sort]);
  return (
    <>
      <div className="catalog-toolbar">
        <label>Search models<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. L3110" /></label>
        <label>Printer series<select value={series} onChange={(event) => setSeries(event.target.value)}><option>All</option><option value="L">Epson L Series</option><option value="SX">Epson SX Series</option><option value="TX">Epson TX Series</option><option value="PX">Epson PX Series</option></select></label>
        <label>Sort<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="model">Model</option><option value="series">Series</option></select></label>
        <span className="result-count">{filtered.length} models</span>
      </div>
      {filtered.length ? <div className="product-grid">{filtered.map((product) => <ProductCard key={product.slug} product={product} />)}</div> : <div className="no-catalog-results"><h2>No matching printers found</h2><p>Try another model or choose a different series.</p></div>}
    </>
  );
}
