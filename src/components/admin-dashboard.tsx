"use client";

import { useEffect, useState } from "react";
import { AdminBlogManager } from "@/components/admin-blog-manager";

type DashboardData = {
  stats: { paidOrders: number; pendingOrders: number; failedOrders: number; downloads: number; totalSalesCents: number };
  products: { id: string; name: string; printerModel: string; priceCents: number; digitalFileName: string | null; digitalFileSize: number | null; isPublished: boolean }[];
  recentOrders: { id: string; orderNumber: string; customerEmail: string; totalCents: number; paymentStatus: string; fulfillmentStatus: string; createdAt: string; items: { quantity: number; product: { name: string; printerModel: string } }[] }[];
};

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  async function load() {
    const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load dashboard.");
    return result as DashboardData;
  }
  function applyData(next: DashboardData) {
    setData(next);
    setPrices(Object.fromEntries(next.products.map((product) => [product.id, (product.priceCents / 100).toFixed(2)])));
  }
  useEffect(() => {
    let active = true;
    load()
      .then((result) => { if (active) applyData(result); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load dashboard."); });
    return () => { active = false; };
  }, []);

  async function updatePrice(id: string) {
    setBusy(id); setMessage(""); setError("");
    try {
      const priceCents = Math.round(Number(prices[id]) * 100);
      if (!Number.isSafeInteger(priceCents) || priceCents <= 0) throw new Error("Enter a valid price greater than zero.");
      const response = await fetch(`/api/admin/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ priceCents }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage("Price updated.");
      applyData(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Price update failed.");
    } finally { setBusy(null); }
  }

  async function upload(id: string, file?: File) {
    if (!file) return;
    setBusy(id); setMessage(""); setError("");
    try {
      const form = new FormData(); form.set("file", file);
      const response = await fetch(`/api/admin/products/${id}/file`, { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(result.message);
      applyData(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Upload failed.");
    } finally { setBusy(null); }
  }

  async function resend(orderId: string) {
    setBusy(orderId); setMessage(""); setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/resend`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not resend order delivery.");
    } finally { setBusy(null); }
  }

  async function refund(orderId: string) {
    if (!window.confirm("Refund this payment and revoke future download access?")) return;
    setBusy(orderId); setMessage(""); setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/refund`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(result.message);
      applyData(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Refund failed.");
    } finally { setBusy(null); }
  }

  if (error && !data) return <p className="form-error">{error}</p>;
  if (!data) return <p>Loading dashboard…</p>;
  return <div className="admin-dashboard">
    <div className="admin-topline"><div><p className="eyebrow">Epson Centre administration</p><h2>Dashboard</h2></div><button className="button button-outline" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.reload(); }}>Sign Out</button></div>
    {message && <p className="form-success" role="status">{message}</p>}{error && <p className="form-error" role="alert">{error}</p>}
    <div className="admin-stat-grid">{[["Total sales", `$${(data.stats.totalSalesCents / 100).toFixed(2)}`], ["Paid orders", data.stats.paidOrders], ["Pending", data.stats.pendingOrders], ["Failed payments", data.stats.failedOrders], ["Downloads", data.stats.downloads]].map(([label, value]) => <article key={label}><small>{label}</small><strong>{value}</strong></article>)}</div>
    <section className="admin-section"><h2>Products &amp; private archives</h2><p className="admin-hint">A product without a configured digital file cannot be purchased. Upload a ZIP or RAR here; known shared archive names are assigned to every model they list. Uploading another archive for those models replaces the current file. Files are kept in private object storage.</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Price (USD)</th><th>Digital file</th><th>Actions</th></tr></thead><tbody>{data.products.map((product) => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.printerModel} · {product.isPublished ? "Published" : "Unpublished"}</small></td><td><input aria-label={`Price for ${product.printerModel}`} className="admin-price" type="number" min="0.01" step="0.01" value={prices[product.id] ?? ""} onChange={(event) => setPrices({ ...prices, [product.id]: event.target.value })} /></td><td>{product.digitalFileName ? <><strong>{product.digitalFileName}</strong><small>{product.digitalFileSize ? `${(product.digitalFileSize / 1024 / 1024).toFixed(2)} MB` : ""}</small></> : <span className="file-missing">Digital file not configured</span>}</td><td><div className="admin-actions"><button className="button button-outline" disabled={busy === product.id} onClick={() => updatePrice(product.id)}>Save Price</button><label className="button button-red upload-button">{busy === product.id ? "Working…" : "Upload archive"}<input type="file" accept=".zip,.rar,application/zip,application/vnd.rar,application/x-rar-compressed" disabled={busy === product.id} onChange={(event) => { void upload(product.id, event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label></div></td></tr>)}</tbody></table></div></section>
    <AdminBlogManager />
    <section className="admin-section"><h2>Recent orders</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Products</th><th>Amount</th><th>Payment</th><th>Delivery</th><th>Actions</th></tr></thead><tbody>{data.recentOrders.map((order) => <tr key={order.id}><td>{order.orderNumber}<small>{new Date(order.createdAt).toLocaleString()}</small></td><td>{order.customerEmail}</td><td>{order.items.map((item) => `${item.product.printerModel} × ${item.quantity}`).join(", ")}</td><td>${(order.totalCents / 100).toFixed(2)}</td><td>{order.paymentStatus}</td><td>{order.fulfillmentStatus}</td><td><div className="admin-actions">{order.paymentStatus === "PAID" && order.fulfillmentStatus !== "REVOKED" && <><button className="button button-outline" disabled={busy === order.id} onClick={() => resend(order.id)}>Resend email</button><button className="button button-outline refund-button" disabled={busy === order.id} onClick={() => refund(order.id)}>Refund</button></>}</div></td></tr>)}</tbody></table></div></section>
  </div>;
}
