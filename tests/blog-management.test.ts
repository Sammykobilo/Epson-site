import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  admin: vi.fn(),
  blogPost: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/admin-auth", () => ({ isAdmin: mocks.admin }));
vi.mock("@/lib/prisma", () => ({ prisma: { blogPost: mocks.blogPost } }));

import { GET as adminList, POST as createPost } from "@/app/api/admin/blog/route";
import { DELETE as deletePost, PATCH as updatePost } from "@/app/api/admin/blog/[id]/route";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/blog-content";

const validPost = {
  title: "A useful Epson maintenance guide",
  slug: "useful-epson-maintenance-guide",
  excerpt: "A practical guide to Epson printer maintenance and compatible service steps.",
  content: "Check the exact model label before beginning.\n\nFollow only instructions supplied for that model.",
  seoTitle: "Epson maintenance guide",
  seoDescription: "Learn about careful Epson printer maintenance.",
  keywords: ["Epson printer", "maintenance"],
  featuredImage: null,
  relatedProductSlugs: ["epson-l3110-resetter"],
  published: true,
};

function request(body: unknown) {
  return new Request("http://localhost/api/admin/blog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("admin blog management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.admin.mockResolvedValue(true);
    process.env.DATABASE_URL = "postgresql://test";
  });

  it("requires an admin session for listing posts", async () => {
    mocks.admin.mockResolvedValue(false);

    const response = await adminList();

    expect(response.status).toBe(401);
    expect(mocks.blogPost.findMany).not.toHaveBeenCalled();
  });

  it("rejects malformed slugs and unsafe featured image URLs", async () => {
    const response = await createPost(request({
      ...validPost,
      slug: "Not a valid slug",
      featuredImage: "https://third-party.example/image.png",
    }));

    expect(response.status).toBe(400);
    expect(mocks.blogPost.create).not.toHaveBeenCalled();
  });

  it("creates a post with publication timestamp only when published", async () => {
    mocks.blogPost.create.mockImplementation(({ data }) => Promise.resolve({ id: "post-1", ...data }));

    const response = await createPost(request(validPost));
    const result = await response.json();

    expect(response.status).toBe(201);
    expect(result.post.publishedAt).toEqual(expect.any(String));
    expect(mocks.blogPost.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ published: true, relatedProductSlugs: validPost.relatedProductSlugs }),
    }));
  });

  it("preserves the original publish date while editing published content", async () => {
    const publishedAt = new Date("2025-01-01T00:00:00.000Z");
    mocks.blogPost.findUnique.mockResolvedValue({ published: true, publishedAt });
    mocks.blogPost.update.mockImplementation(({ data }) => Promise.resolve({ id: "post-1", ...data }));

    const response = await updatePost(request({ title: "A revised useful Epson guide" }), { params: Promise.resolve({ id: "post-1" }) });

    expect(response.status).toBe(200);
    expect(mocks.blogPost.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ publishedAt }),
    }));
  });

  it("sets unpublished posts to drafts without a publication timestamp", async () => {
    mocks.blogPost.findUnique.mockResolvedValue({ published: true, publishedAt: new Date() });
    mocks.blogPost.update.mockResolvedValue({ id: "post-1" });

    const response = await updatePost(request({ published: false }), { params: Promise.resolve({ id: "post-1" }) });

    expect(response.status).toBe(200);
    expect(mocks.blogPost.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ published: false, publishedAt: null }),
    }));
  });

  it("returns not found when deleting a missing post", async () => {
    mocks.blogPost.delete.mockRejectedValue({ code: "P2025" });

    const response = await deletePost(new Request("http://localhost"), { params: Promise.resolve({ id: "missing" }) });

    expect(response.status).toBe(404);
  });
});

describe("public blog visibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "postgresql://test";
  });

  it("lists only published database posts and retains the original static guides", async () => {
    mocks.blogPost.findMany
      .mockResolvedValueOnce([{
        slug: "published-new-guide",
        title: "New guide",
        excerpt: "Published excerpt",
        seoTitle: null,
        seoDescription: null,
        keywords: [],
        relatedProductSlugs: [],
        featuredImage: null,
        publishedAt: new Date("2025-01-01T00:00:00.000Z"),
      }])
      .mockResolvedValueOnce([]);

    const posts = await getBlogPosts();

    expect(mocks.blogPost.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { published: true },
    }));
    expect(posts.some((post) => post.slug === "published-new-guide")).toBe(true);
    expect(posts.some((post) => post.slug === "how-to-reset-epson-l3110")).toBe(true);
  });

  it("does not return unpublished database posts by their slug", async () => {
    mocks.blogPost.findUnique.mockResolvedValue({
      slug: "draft-only-post",
      published: false,
      title: "Draft post",
      excerpt: "This draft should not be visible on the public site.",
      content: "Draft content remains hidden until the administrator publishes this post.",
      seoTitle: null,
      seoDescription: null,
      keywords: [],
      relatedProductSlugs: [],
      featuredImage: null,
      publishedAt: null,
    });

    const post = await getBlogPostBySlug("draft-only-post");

    expect(post).toBeUndefined();
    expect(mocks.blogPost.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: "draft-only-post" },
    }));
  });

  it("hides a static fallback while an administrator has saved it as a draft", async () => {
    mocks.blogPost.findUnique.mockResolvedValue({
      slug: "how-to-reset-epson-l3110",
      published: false,
      title: "Unpublished L3110 guide",
      excerpt: "An unpublished edited guide that must not be publicly visible.",
      content: "This draft replaces a static guide and remains private until published.",
      seoTitle: null,
      seoDescription: null,
      keywords: [],
      relatedProductSlugs: [],
      featuredImage: null,
      publishedAt: null,
    });

    const post = await getBlogPostBySlug("how-to-reset-epson-l3110");

    expect(post).toBeUndefined();
  });
});
