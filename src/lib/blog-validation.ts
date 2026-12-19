import { z } from "zod";

const slugSchema = z.string().trim().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const blogPostSchema = z.object({
  title: z.string().trim().min(5).max(180),
  slug: slugSchema,
  excerpt: z.string().trim().min(20).max(320),
  content: z.string().trim().min(50).max(60000),
  seoTitle: z.string().trim().max(180).nullable(),
  seoDescription: z.string().trim().max(320).nullable(),
  featuredImage: z.string().trim().max(500).nullable().refine(
    (value) => value === null || (/^\/blog-images\/[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) && !value.includes("..")),
    "Featured images must use a local /blog-images/ path.",
  ),
  keywords: z.array(z.string().trim().min(1).max(80)).max(15),
  relatedProductSlugs: z.array(slugSchema).max(21),
  published: z.boolean(),
});

export const blogPostUpdateSchema = blogPostSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
);
