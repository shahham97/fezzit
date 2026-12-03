"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { formatDate } from "@/lib/utils";
import { createBlogCategoryAction, deleteBlogPostAction, saveBlogPostAction } from "./actions";

type PostItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  featuredImageAlt: string | null;
  ogImage: string | null;
  authorName: string;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
  publishedAt: string | null;
  canonicalUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  categoryId: string | null;
  categoryName: string | null;
  tags: string[];
  updatedAt: string;
};

const EMPTY = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  excerpt: "",
  content: "<p></p>",
  featuredImage: "",
  featuredImageAlt: "",
  ogImage: "",
  authorName: "Hammad Saif",
  status: "DRAFT" as "DRAFT" | "SCHEDULED" | "PUBLISHED",
  publishedAt: "",
  canonicalUrl: "",
  metaTitle: "",
  metaDescription: "",
  noindex: false,
  categoryId: "",
  tagsText: "",
};

export default function BlogClient({
  posts,
  categories,
}: {
  posts: PostItem[];
  categories: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<typeof EMPTY | null>(null);
  const [newCat, setNewCat] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function uploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
    if (json.ok && json.url) setEditing({ ...editing, featuredImage: json.url });
    else setMsg(json.error ?? "Upload failed.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Editorial</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Blog CMS</h1>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY })}
          className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 cursor-pointer"
        >
          + New Article
        </button>
      </div>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newCat.trim()) return;
          start(async () => {
            await createBlogCategoryAction(newCat);
            setNewCat("");
            router.refresh();
          });
        }}
        className="flex flex-wrap items-center gap-2 rounded-xl glass-panel p-4"
      >
        <input
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          placeholder="New blog category..."
          className="flex-1 min-w-[200px] rounded-lg bg-obsidian border border-white/12 px-3 py-1.5 text-xs text-silver"
        />
        <button type="submit" disabled={pending} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-silver cursor-pointer">
          Add Category
        </button>
      </form>

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await saveBlogPostAction(editing);
              if (!res.ok) setMsg(res.error ?? "Failed to save article.");
              else {
                setEditing(null);
                setMsg("Article saved.");
                router.refresh();
              }
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4 border border-gold/30"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-silver">
              {editing.id ? `Edit: ${editing.title}` : "Write New Article"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-steel hover:text-silver cursor-pointer">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Title *</label>
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">URL Slug (auto if blank)</label>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as typeof editing.status })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              >
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Publish / Schedule Date</label>
              <input
                type="datetime-local"
                value={editing.publishedAt}
                onChange={(e) => setEditing({ ...editing, publishedAt: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Category</label>
              <select
                value={editing.categoryId}
                onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              >
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Author</label>
              <input
                value={editing.authorName}
                onChange={(e) => setEditing({ ...editing, authorName: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-steel mb-1">Excerpt</label>
            <textarea
              rows={2}
              value={editing.excerpt}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>

          <div>
            <label className="block text-xs text-steel mb-1">Article Content</label>
            <RichTextEditor value={editing.content} onChange={(html) => setEditing({ ...editing, content: html })} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Featured Image</label>
              <div className="flex gap-2">
                <input
                  value={editing.featuredImage}
                  onChange={(e) => setEditing({ ...editing, featuredImage: e.target.value })}
                  placeholder="/media/..."
                  className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
                />
                <label className="rounded-lg border border-white/15 px-3 py-2 text-xs text-silver cursor-pointer">
                  Upload
                  <input type="file" accept="image/*" onChange={uploadImage} className="hidden" />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Tags (comma separated)</label>
              <input
                value={editing.tagsText}
                onChange={(e) => setEditing({ ...editing, tagsText: e.target.value })}
                placeholder="SEO, Next.js, Automation"
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={editing.metaTitle}
              onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })}
              placeholder="Meta Title"
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <input
              value={editing.metaDescription}
              onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
              placeholder="Meta Description"
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <input
              value={editing.canonicalUrl}
              onChange={(e) => setEditing({ ...editing, canonicalUrl: e.target.value })}
              placeholder="Canonical URL (optional)"
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-silver">
              <input type="checkbox" checked={editing.noindex} onChange={(e) => setEditing({ ...editing, noindex: e.target.checked })} />
              Hide from search engines (noindex)
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-4 py-2 text-xs text-silver cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
                {pending ? "Saving..." : "Save Article"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl glass-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] text-steel uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">Article</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Updated</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {posts.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4">
                  <p className="font-medium text-silver">{p.title}</p>
                  <p className="text-[11px] text-steel">/blog/{p.slug}</p>
                </td>
                <td className="py-3 px-4 text-steel">{p.categoryName ?? "—"}</td>
                <td className="py-3 px-4">
                  <span className="rounded-full bg-gold/15 border border-gold/30 px-2.5 py-0.5 text-[10px] text-gold">
                    {p.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-steel">{formatDate(p.updatedAt)}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        id: p.id,
                        title: p.title,
                        slug: p.slug,
                        excerpt: p.excerpt ?? "",
                        content: p.content,
                        featuredImage: p.featuredImage ?? "",
                        featuredImageAlt: p.featuredImageAlt ?? "",
                        ogImage: p.ogImage ?? "",
                        authorName: p.authorName,
                        status: p.status,
                        publishedAt: p.publishedAt ? p.publishedAt.slice(0, 16) : "",
                        canonicalUrl: p.canonicalUrl ?? "",
                        metaTitle: p.metaTitle ?? "",
                        metaDescription: p.metaDescription ?? "",
                        noindex: p.noindex,
                        categoryId: p.categoryId ?? "",
                        tagsText: p.tags.join(", "),
                      })
                    }
                    className="text-gold hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${p.title}"?`)) {
                        start(async () => {
                          await deleteBlogPostAction(p.id);
                          router.refresh();
                        });
                      }
                    }}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
