import { prisma } from "@/lib/prisma";
import { products } from "@/lib/catalog";

export type StaticArticle = {
  slug: string;
  title: string;
  description: string;
  model: string;
  sections: [string, string][];
};

export const staticArticles: StaticArticle[] = [
  {
    slug: "how-to-reset-epson-l3110",
    title: "How to Reset Epson L3110 Printer",
    description: "Understand Epson L3110 maintenance messages, compatibility, and what to check before using a resetter.",
    model: "L3110",
    sections: [
      ["Start by identifying the message", "Read the exact message or indicator pattern shown by your Epson L3110. A service or maintenance alert should be distinguished from connection, paper, ink, or print-quality problems; those issues require different troubleshooting."],
      ["What does a resetter do?", "An adjustment program is a model-specific maintenance utility. Its functions depend on the program version. A counter reset changes recorded maintenance information, but does not physically clean or replace a waste ink pad."],
      ["Check compatibility before proceeding", "Confirm the model printed on the printer itself and match it to the program documentation. Do not rely on a similar model number. Review the included system requirements and instructions before running any utility."],
      ["General preparation steps", "Back up or save any work, connect the printer as directed by the verified instructions, and follow only prompts that clearly match the supplied L3110 program. If the procedure differs, stop and contact support rather than guessing."],
      ["If the printer still reports an error", "A reset may not resolve a physical maintenance issue or another printer fault. If the message persists, or you see unusual noises, leaks, or print problems, stop and seek appropriate printer service."],
    ],
  },
  {
    slug: "epson-l3150-adjustment-program-guide",
    title: "Epson L3150 Adjustment Program Guide",
    description: "A practical overview of Epson L3150 adjustment programs, model compatibility, and careful maintenance troubleshooting.",
    model: "L3150",
    sections: [
      ["What is an Epson L3150 adjustment program?", "It is a model-specific software utility intended for selected maintenance functions. Functions vary by program build. Verify the exact model and version before use."],
      ["Understanding the maintenance counter", "Certain printer maintenance activities may be tracked by counters. An alert should be interpreted alongside the exact error message and printer condition. Resetting a counter is not the same as replacing or servicing the physical ink pad."],
      ["Before you use a program", "Check that the printer label says L3150, review the provided instructions and system requirements, and use a trusted file source. Do not continue if program prompts do not match the documentation."],
      ["Troubleshooting other L3150 problems", "Connectivity issues, low ink, paper jams, and print-quality issues may have causes unrelated to a maintenance counter. Diagnose the specific symptom before considering an adjustment tool."],
    ],
  },
  {
    slug: "epson-waste-ink-pad-counter-explained",
    title: "Epson Waste Ink Pad Counter Explained",
    description: "Learn what Epson waste ink pad counters are, what a counter reset does, and why it is not physical printer maintenance.",
    model: "L3110",
    sections: [
      ["What is waste ink?", "Inkjet printers may collect waste ink from certain operations such as cleaning cycles. Some models record related maintenance information in counters and may show a service alert."],
      ["What a counter reset changes", "A supported utility may change a software-maintained counter. This does not remove waste ink, inspect a pad, or restore a worn component. Physical maintenance may still be required."],
      ["How to respond to a maintenance alert", "Note the exact message and model, check for other symptoms, and refer to the appropriate model documentation. If physical servicing may be needed, arrange that before relying on a counter change."],
      ["Choose model-specific information", "Maintenance options differ by printer model and software version. Confirm compatibility for your printer and avoid generic reset instructions that do not match your device."],
    ],
  },
];

export type BlogPostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  seoTitle: string | null;
  seoDescription: string | null;
  keywords: string[];
  relatedProductSlugs: string[];
  featuredImage: string | null;
  publishedAt: Date | null;
};

export type BlogPostContent = BlogPostSummary & {
  content: string;
  sections?: [string, string][];
  model?: string;
};

const staticPost = (article: StaticArticle): BlogPostContent => ({
  slug: article.slug,
  title: article.title,
  excerpt: article.description,
  seoTitle: null,
  seoDescription: null,
  keywords: [],
  relatedProductSlugs: products.filter((product) => product.model === article.model).map((product) => product.slug),
  featuredImage: null,
  publishedAt: null,
  content: article.sections.map(([, text]) => text).join("\n\n"),
  sections: article.sections,
  model: article.model,
});

function safeFeaturedImage(path: string | null): string | null {
  return path && /^\/blog-images\/[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(path) && !path.includes("..")
    ? path
    : null;
}

export async function getBlogPosts(): Promise<BlogPostSummary[]> {
  const [publishedPosts, draftSlugs] = process.env.DATABASE_URL
    ? await Promise.all([
        prisma.blogPost.findMany({
          where: { published: true },
          orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
          select: {
            slug: true,
            title: true,
            excerpt: true,
            seoTitle: true,
            seoDescription: true,
            keywords: true,
            relatedProductSlugs: true,
            featuredImage: true,
            publishedAt: true,
          },
        }),
        prisma.blogPost.findMany({ where: { published: false }, select: { slug: true } }),
      ])
    : [[], []];

  const postsBySlug = new Map(publishedPosts.map((post) => [post.slug, {
    ...post,
    featuredImage: safeFeaturedImage(post.featuredImage),
  }]));
  const drafts = new Set(draftSlugs.map((post) => post.slug));
  for (const article of staticArticles) {
    if (!postsBySlug.has(article.slug) && !drafts.has(article.slug)) {
      postsBySlug.set(article.slug, {
        slug: article.slug,
        title: article.title,
        excerpt: article.description,
        seoTitle: null,
        seoDescription: null,
        keywords: [],
        relatedProductSlugs: [],
        featuredImage: null,
        publishedAt: null,
      });
    }
  }
  const staticOrder = new Map(staticArticles.map((article, index) => [article.slug, index]));
  return [...postsBySlug.values()].sort((a, b) => {
    const dateComparison = (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
    if (dateComparison) return dateComparison;
    const aOrder = staticOrder.get(a.slug);
    const bOrder = staticOrder.get(b.slug);
    if (aOrder !== undefined && bOrder !== undefined) return aOrder - bOrder;
    return a.title.localeCompare(b.title);
  });
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostContent | undefined> {
  if (process.env.DATABASE_URL) {
    const post = await prisma.blogPost.findUnique({
      where: { slug },
      select: {
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        seoTitle: true,
        seoDescription: true,
        keywords: true,
        relatedProductSlugs: true,
        featuredImage: true,
        publishedAt: true,
        published: true,
      },
    });
    if (post) {
      return post.published ? { ...post, featuredImage: safeFeaturedImage(post.featuredImage) } : undefined;
    }
  }
  const article = staticArticles.find((entry) => entry.slug === slug);
  return article ? staticPost(article) : undefined;
}
