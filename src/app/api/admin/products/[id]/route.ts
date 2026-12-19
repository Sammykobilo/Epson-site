import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(3).max(180).optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180).optional(),
  printerModel: z.string().trim().min(2).max(30).optional(),
  series: z.enum(["L", "SX", "TX", "PX"]).optional(),
  description: z.string().trim().min(10).max(10000).optional(),
  shortDescription: z.string().trim().min(5).max(300).optional(),
  priceCents: z.number().int().positive().max(10000000).optional(),
  downloadLimit: z.number().int().min(1).max(20).optional(),
  downloadExpiryDays: z.number().int().min(1).max(30).optional(),
  seoTitle: z.string().max(180).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
  isPublished: z.boolean().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return NextResponse.json({ error: "Check the product changes and try again." }, { status: 400 });
  try {
    const { id } = await context.params;
    const product = await prisma.product.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Admin product update failed:", error);
    return NextResponse.json({ error: "Could not update product. Check the product ID and unique fields." }, { status: 404 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const { id } = await context.params;
    await prisma.product.update({ where: { id }, data: { isPublished: false } });
    return NextResponse.json({ message: "Product unpublished." });
  } catch (error) {
    console.error("Admin product unpublish failed:", error);
    return NextResponse.json({ error: "Could not unpublish product." }, { status: 404 });
  }
}
