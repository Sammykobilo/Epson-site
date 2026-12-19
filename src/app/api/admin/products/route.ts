import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const productSchema = z.object({
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  printerModel: z.string().trim().min(2).max(30),
  series: z.enum(["L", "SX", "TX", "PX"]),
  description: z.string().trim().min(10).max(10000),
  shortDescription: z.string().trim().min(5).max(300),
  priceCents: z.number().int().positive().max(10000000),
  downloadLimit: z.number().int().min(1).max(20).default(3),
  downloadExpiryDays: z.number().int().min(1).max(30).default(7),
  seoTitle: z.string().max(180).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
  isPublished: z.boolean().default(true),
});

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const products = await prisma.product.findMany({
    orderBy: { printerModel: "asc" },
    select: { id: true, name: true, slug: true, printerModel: true, series: true, priceCents: true, digitalFileName: true, digitalFileSize: true, downloadLimit: true, downloadExpiryDays: true, isPublished: true, updatedAt: true },
  });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the product fields and try again." }, { status: 400 });
  try {
    const product = await prisma.product.create({ data: parsed.data });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Admin product creation failed:", error);
    return NextResponse.json({ error: "Could not create product. The model or URL may already exist." }, { status: 409 });
  }
}
