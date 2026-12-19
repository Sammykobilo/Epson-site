import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { products } from "@/lib/catalog";
import { blogPostUpdateSchema } from "@/lib/blog-validation";
import { isPrismaErrorCode } from "@/lib/prisma-errors";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = blogPostUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the blog post fields and try again." }, { status: 400 });
  if (parsed.data.relatedProductSlugs?.some((slug) => !products.some((product) => product.slug === slug))) {
    return NextResponse.json({ error: "Choose valid related printer models." }, { status: 400 });
  }

  try {
    const existing = await prisma.blogPost.findUnique({ where: { id }, select: { published: true, publishedAt: true } });
    if (!existing) return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    const publishedAt = parsed.data.published === undefined
      ? existing.publishedAt
      : parsed.data.published
        ? existing.publishedAt ?? new Date()
        : null;
    const post = await prisma.blogPost.update({
      where: { id },
      data: { ...parsed.data, publishedAt },
    });
    return NextResponse.json({ post });
  } catch (error) {
    console.error("Admin blog post update failed:", error);
    if (isPrismaErrorCode(error, "P2002")) {
      return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 });
    }
    if (isPrismaErrorCode(error, "P2025")) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Could not update the blog post." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  try {
    await prisma.blogPost.delete({ where: { id } });
    return NextResponse.json({ message: "Blog post deleted." });
  } catch (error) {
    console.error("Admin blog post deletion failed:", error);
    if (isPrismaErrorCode(error, "P2025")) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Could not delete the blog post." }, { status: 500 });
  }
}
