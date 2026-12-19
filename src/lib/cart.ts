"use client";

import { useSyncExternalStore } from "react";
import type { Product } from "./catalog";

export type CartLine = { slug: string; quantity: number; priceCents?: number };
const CART_KEY = "epson-centre-cart";
const listeners = new Set<() => void>();
let cachedSnapshot = "[]";
let initialized = false;

function readSnapshot() {
  if (typeof window === "undefined") return "[]";
  const current = window.localStorage.getItem(CART_KEY) ?? "[]";
  if (!initialized || cachedSnapshot !== current) {
    cachedSnapshot = current;
    initialized = true;
  }
  return cachedSnapshot;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function save(lines: CartLine[]) {
  cachedSnapshot = JSON.stringify(lines);
  initialized = true;
  window.localStorage.setItem(CART_KEY, cachedSnapshot);
  listeners.forEach((listener) => listener());
}

export function getCart(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(readSnapshot());
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line): line is CartLine =>
        typeof line?.slug === "string" &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0 &&
        line.quantity <= 20 &&
        (line.priceCents === undefined || (Number.isSafeInteger(line.priceCents) && line.priceCents > 0)),
    );
  } catch {
    return [];
  }
}

export function addToCart(slug: string, priceCents = 1000) {
  const lines = getCart();
  const existing = lines.find((line) => line.slug === slug);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + 1, 20);
    existing.priceCents = priceCents;
  } else lines.push({ slug, quantity: 1, priceCents });
  save(lines);
}

export function updateCart(slug: string, quantity: number) {
  const lines = getCart()
    .map((line) => (line.slug === slug ? { ...line, quantity } : line))
    .filter((line) => line.quantity > 0);
  save(lines);
}

export function removeFromCart(slug: string) {
  save(getCart().filter((line) => line.slug !== slug));
}

export function buyNow(slug: string, priceCents = 1000) {
  save([{ slug, quantity: 1, priceCents }]);
}

export function useCart() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => "[]");
  let lines: CartLine[] = [];
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (Array.isArray(parsed)) lines = parsed as CartLine[];
  } catch {
    lines = [];
  }
  return { lines, count: lines.reduce((sum, line) => sum + line.quantity, 0) };
}

export function cartTotal(lines: CartLine[], products: Product[]) {
  return lines.reduce((total, line) => {
    const product = products.find((entry) => entry.slug === line.slug);
    return total + (product ? (line.priceCents ?? product.priceCents ?? 1000) * line.quantity : 0);
  }, 0);
}
