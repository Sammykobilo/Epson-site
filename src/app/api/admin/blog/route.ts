import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { products } from "@/lib/catalog";
import { blogPostSchema } from "@/lib/blog-validation";
import { isPrismaErrorCode } from "@/lib/prisma-errors";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const posts = await prisma.blogPost.findMany({ orderBy: [{ updatedAt: "desc" }] });
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = blogPostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the blog post fields and try again." }, { status: 400 });
  if (parsed.data.relatedProductSlugs.some((slug) => !products.some((product) => product.slug === slug))) {
    return NextResponse.json({ error: "Choose valid related printer models." }, { status: 400 });
  }

  try {
    const post = await prisma.blogPost.create({
      data: {
        ...parsed.data,
        publishedAt: parsed.data.published ? new Date() : null,
      },
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Admin blog post creation failed:", error);
    if (isPrismaErrorCode(error, "P2002")) {
      return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create the blog post." }, { status: 500 });
  }
}
