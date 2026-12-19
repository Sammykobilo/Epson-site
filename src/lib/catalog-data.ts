import { products as starterProducts, type Product } from "./catalog";
import { prisma } from "./prisma";

export async function getCatalogProducts(): Promise<Product[]> {
  if (!process.env.DATABASE_URL) return starterProducts.map((product) => ({ ...product, priceCents: 1000, available: false }));
  const records = await prisma.product.findMany({
    where: { isPublished: true },
    orderBy: { printerModel: "asc" },
    select: { printerModel: true, series: true, slug: true, shortDescription: true, priceCents: true, digitalFileKey: true, digitalFileName: true },
  });
  return records.map((product) => ({
    model: product.printerModel,
    series: product.series as Product["series"],
    slug: product.slug,
    summary: product.shortDescription,
    priceCents: product.priceCents,
    available: Boolean(product.digitalFileKey && product.digitalFileName),
  }));
}

export async function getCatalogProductBySlug(slug: string): Promise<Product | undefined> {
  if (!process.env.DATABASE_URL) {
    const product = starterProducts.find((entry) => entry.slug === slug);
    return product ? { ...product, priceCents: 1000, available: false } : undefined;
  }
  const product = await prisma.product.findUnique({
    where: { slug, isPublished: true },
    select: { printerModel: true, series: true, slug: true, shortDescription: true, priceCents: true, digitalFileKey: true, digitalFileName: true },
  });
  if (!product) return undefined;
  return {
    model: product.printerModel,
    series: product.series as Product["series"],
    slug: product.slug,
    summary: product.shortDescription,
    priceCents: product.priceCents,
    available: Boolean(product.digitalFileKey && product.digitalFileName),
  };
}
