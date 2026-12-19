"use client";

import { useEffect, useState } from "react";
import { products } from "@/lib/catalog";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle: string | null;
  seoDescription: string | null;
  keywords: string[];
  featuredImage: string | null;
  relatedProductSlugs: string[];
  published: boolean;
  updatedAt: string;
};

type Draft = Omit<Post, "id" | "updatedAt">;

const emptyDraft: Draft = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  seoTitle: null,
  seoDescription: null,
  keywords: [],
  featuredImage: null,
  relatedProductSlugs: [],
  published: false,
};

export function AdminBlogManager() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [keywordsInput, setKeywordsInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadPosts() {
    const response = await fetch("/api/admin/blog", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load blog posts.");
    setPosts(result.posts as Post[]);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/blog", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load blog posts.");
        if (active) setPosts(result.posts as Post[]);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load blog posts.");
      });
    return () => { active = false; };
  }, []);

  function startNew() {
    setSelectedId(null);
    setDraft(emptyDraft);
    setKeywordsInput("");
    setError("");
    setMessage("");
  }

  function editPost(post: Post) {
    setSelectedId(post.id);
    setDraft({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      keywords: post.keywords,
      featuredImage: post.featuredImage,
      relatedProductSlugs: post.relatedProductSlugs,
      published: post.published,
    });
    setKeywordsInput(post.keywords.join(", "));
    setError("");
    setMessage("");
  }

  async function savePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = {
        ...draft,
        keywords: keywordsInput.split(",").map((item) => item.trim()).filter(Boolean),
      };
      const response = await fetch(selectedId ? `/api/admin/blog/${selectedId}` : "/api/admin/blog", {
        method: selectedId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save blog post.");
      await loadPosts();
      setMessage(selectedId ? "Blog post updated." : "Blog post created.");
      if (!selectedId) editPost(result.post as Post);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save blog post.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost() {
    if (!selectedId || !window.confirm("Permanently delete this blog post?")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/blog/${selectedId}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete blog post.");
      await loadPosts();
      startNew();
      setMessage("Blog post deleted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete blog post.");
    } finally {
      setBusy(false);
    }
  }

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return <section className="admin-section">
    <div className="admin-blog-heading"><div><h2>Blog posts</h2><p className="admin-hint">Create and manage guides, search metadata, printer links, and publication status.</p></div><button className="button button-outline" type="button" onClick={startNew}>New post</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="form-success" role="status">{message}</p>}
    <div className="admin-blog-layout">
      <div className="admin-blog-list">
        <h3>All posts ({posts.length})</h3>
        {posts.length === 0 && <p>No database posts yet. Existing guides remain available.</p>}
        {posts.map((post) => <button className={`admin-blog-item${selectedId === post.id ? " is-selected" : ""}`} key={post.id} onClick={() => editPost(post)}>
          <strong>{post.title}</strong><small>/{post.slug}/ · {post.published ? "Published" : "Draft"}</small>
        </button>)}
      </div>
      <form className="admin-blog-form" onSubmit={savePost}>
        <h3>{selectedId ? "Edit post" : "Create post"}</h3>
        <label>Title<input required minLength={5} maxLength={180} value={draft.title} onChange={(event) => update("title", event.target.value)} /></label>
        <label>URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} value={draft.slug} onChange={(event) => update("slug", event.target.value)} /></label>
        <label>Excerpt<textarea required minLength={20} maxLength={320} rows={3} value={draft.excerpt} onChange={(event) => update("excerpt", event.target.value)} /></label>
        <label>Article content<textarea required minLength={50} maxLength={60000} rows={10} value={draft.content} onChange={(event) => update("content", event.target.value)} /><small>Use blank lines to separate paragraphs.</small></label>
        <label>SEO title<input maxLength={180} value={draft.seoTitle ?? ""} onChange={(event) => update("seoTitle", event.target.value || null)} /></label>
        <label>SEO description<textarea maxLength={320} rows={2} value={draft.seoDescription ?? ""} onChange={(event) => update("seoDescription", event.target.value || null)} /></label>
        <label>Keywords (comma-separated)<input value={keywordsInput} onChange={(event) => setKeywordsInput(event.target.value)} /></label>
        <label>Featured image path<input placeholder="/blog-images/example.webp" value={draft.featuredImage ?? ""} onChange={(event) => update("featuredImage", event.target.value || null)} /><small>Use an image already deployed under public/blog-images/.</small></label>
        <fieldset className="admin-blog-products"><legend>Related printer models</legend>{products.map((product) => <label key={product.slug}><input type="checkbox" checked={draft.relatedProductSlugs.includes(product.slug)} onChange={(event) => update("relatedProductSlugs", event.target.checked ? [...draft.relatedProductSlugs, product.slug] : draft.relatedProductSlugs.filter((slug) => slug !== product.slug))} /> Epson {product.model}</label>)}</fieldset>
        <label className="admin-blog-publish"><input type="checkbox" checked={draft.published} onChange={(event) => update("published", event.target.checked)} /> Publish this post</label>
        <div className="admin-actions"><button className="button button-red" type="submit" disabled={busy}>{busy ? "Saving…" : selectedId ? "Save changes" : "Create post"}</button>{selectedId && <button className="button button-outline refund-button" type="button" disabled={busy} onClick={() => void deletePost()}>Delete post</button>}</div>
      </form>
    </div>
  </section>;
}
