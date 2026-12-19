"use client";

import { useState } from "react";

export function ContactForm() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Message could not be sent.");
      setStatus(result.message);
      event.currentTarget.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Message could not be sent. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="contact-form" onSubmit={submit}><h2>Send a message</h2><label>Name<input name="name" required maxLength={120} autoComplete="name" /></label><label>Email<input name="email" required type="email" maxLength={254} autoComplete="email" /></label><label>Order Number <small>(optional)</small><input name="orderNumber" maxLength={80} /></label><label>Subject<select name="subject" required defaultValue=""><option value="" disabled>Select a topic</option><option>Orders</option><option>Payments</option><option>Download problems</option><option>Product compatibility</option><option>Reset instructions</option><option>Other support</option></select></label><label>Message<textarea name="message" required minLength={10} maxLength={5000} rows={6} /></label>{error && <p className="form-error" role="alert">{error}</p>}{status && <p className="form-success" role="status">{status}</p>}<button className="button button-red" disabled={loading}>{loading ? "Sending…" : "Send Message"}</button></form>;
}
