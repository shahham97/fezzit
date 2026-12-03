"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import RichTextEditor from "@/components/admin/RichTextEditor";
import {
  createServiceCategoryAction,
  deleteServiceAction,
  moveServiceOrderAction,
  saveServiceAction,
  toggleServiceStatusAction,
} from "./actions";

type CategoryItem = { id: string; name: string };
type ServiceItem = {
  id: string;
  name: string;
  slug: string;
  summary: string;
  content: string;
  icon: string;
  coverImage: string | null;
  features: unknown;
  pricingType: "QUOTE" | "STARTING" | "FIXED" | "RANGE";
  priceFrom: string | null;
  priceTo: string | null;
  currency: string;
  pricingNote: string | null;
  showPricing: boolean;
  seoTitle: string | null;
  metaDescription: string | null;
  status: "DRAFT" | "PUBLISHED";
  order: number;
  isFeatured: boolean;
  showInquiryForm: boolean;
  ctaLabel: string | null;
  ctaHref: string | null;
  categoryId: string | null;
  category: { name: string } | null;
};

const ICONS = [
  "layout", "wordpress", "blocks", "cart", "webflow", "store", "migrate", "app", "mobile", "plug", "pen",
  "search", "cpu", "pin", "gauge", "dashboard", "users", "workflow", "nodes", "zap", "gears", "rocket", "wrench", "lifebuoy",
];

const EMPTY = {
  id: undefined as string | undefined,
  name: "",
  slug: "",
  summary: "",
  content: "<p></p>",
  icon: "app",
  coverImage: "",
  featuresText: "",
  pricingType: "QUOTE" as "QUOTE" | "STARTING" | "FIXED" | "RANGE",
  priceFrom: "",
  priceTo: "",
  currency: "USD",
  pricingNote: "",
  showPricing: false,
  seoTitle: "",
  metaDescription: "",
  status: "PUBLISHED" as "DRAFT" | "PUBLISHED",
  isFeatured: false,
  showInquiryForm: true,
  ctaLabel: "Discuss this service",
  ctaHref: "",
  categoryId: "",
};

export default function ServicesClient({
  services,
  categories,
}: {
  services: ServiceItem[];
  categories: CategoryItem[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<typeof EMPTY | null>(null);
  const [newCat, setNewCat] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const openEdit = (s: ServiceItem) => {
    const feats = Array.isArray(s.features) ? s.features.filter((x): x is string => typeof x === "string").join("\n") : "";
    setEditing({
      id: s.id,
      name: s.name,
      slug: s.slug,
      summary: s.summary,
      content: s.content,
      icon: s.icon,
      coverImage: s.coverImage ?? "",
      featuresText: feats,
      pricingType: s.pricingType,
      priceFrom: s.priceFrom ?? "",
      priceTo: s.priceTo ?? "",
      currency: s.currency,
      pricingNote: s.pricingNote ?? "",
      showPricing: s.showPricing,
      seoTitle: s.seoTitle ?? "",
      metaDescription: s.metaDescription ?? "",
      status: s.status,
      isFeatured: s.isFeatured,
      showInquiryForm: s.showInquiryForm,
      ctaLabel: s.ctaLabel ?? "",
      ctaHref: s.ctaHref ?? "",
      categoryId: s.categoryId ?? "",
    });
    setMsg(null);
  };

  async function uploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
    if (json.ok && json.url) setEditing({ ...editing, coverImage: json.url });
    else setMsg(json.error ?? "Upload failed.");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    start(async () => {
      const res = await saveServiceAction(editing);
      if (!res.ok) setMsg(res.error ?? "Failed to save.");
      else {
        setEditing(null);
        setMsg("Service saved.");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Catalog</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Services Management</h1>
          <p className="text-xs text-steel mt-1">
            Published services automatically update the homepage, services directory, detail pages, and inquiry form dropdown.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY })}
          className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 cursor-pointer"
        >
          + Add Service
        </button>
      </div>

      {msg && (
        <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>
      )}

      {/* Quick Add Category */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newCat.trim()) return;
          start(async () => {
            await createServiceCategoryAction(newCat, "");
            setNewCat("");
            router.refresh();
          });
        }}
        className="flex flex-wrap items-center gap-2 rounded-xl glass-panel p-4"
      >
        <input
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          placeholder="New service category name..."
          className="flex-1 min-w-[200px] rounded-lg bg-obsidian border border-white/12 px-3 py-1.5 text-xs text-silver focus:outline-none focus:border-gold"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-silver hover:border-gold/50 cursor-pointer"
        >
          Add Category
        </button>
      </form>

      {/* Editor Modal / Panel */}
      {editing && (
        <form onSubmit={submit} className="rounded-2xl glass-panel p-6 space-y-5 border border-gold/30">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-silver">
              {editing.id ? `Edit: ${editing.name}` : "Create New Service"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-steel hover:text-silver cursor-pointer">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Service Name *</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Slug (auto if blank)</label>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Category</label>
              <select
                value={editing.categoryId}
                onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Icon</label>
              <select
                value={editing.icon}
                onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              >
                {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as "DRAFT" | "PUBLISHED" })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              >
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Cover Image (upload or URL)</label>
              <div className="flex gap-2">
                <input
                  value={editing.coverImage}
                  onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                  placeholder="/media/..."
                  className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
                />
                <label className="rounded-lg border border-white/15 px-3 py-2 text-xs text-silver hover:border-gold cursor-pointer">
                  Upload
                  <input type="file" accept="image/*" onChange={uploadCover} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-steel mb-1">Short Summary *</label>
            <textarea
              required
              rows={2}
              value={editing.summary}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>

          <div>
            <label className="block text-xs text-steel mb-1">Detailed Content</label>
            <RichTextEditor value={editing.content} onChange={(html) => setEditing({ ...editing, content: html })} />
          </div>

          <div>
            <label className="block text-xs text-steel mb-1">Key Features (one per line)</label>
            <textarea
              rows={3}
              value={editing.featuresText}
              onChange={(e) => setEditing({ ...editing, featuresText: e.target.value })}
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>

          {/* Pricing Management */}
          <div className="rounded-xl border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold">Pricing Configuration</p>
              <label className="flex items-center gap-2 text-xs text-silver">
                <input
                  type="checkbox"
                  checked={editing.showPricing}
                  onChange={(e) => setEditing({ ...editing, showPricing: e.target.checked })}
                />
                Display pricing on public site
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={editing.pricingType}
                onChange={(e) => setEditing({ ...editing, pricingType: e.target.value as typeof editing.pricingType })}
                className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              >
                <option value="QUOTE">Custom Quote</option>
                <option value="STARTING">Starting Price</option>
                <option value="FIXED">Fixed Price</option>
                <option value="RANGE">Price Range</option>
              </select>
              <input
                value={editing.currency}
                onChange={(e) => setEditing({ ...editing, currency: e.target.value.toUpperCase() })}
                maxLength={3}
                placeholder="USD"
                className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
              <input
                type="number"
                value={editing.priceFrom}
                onChange={(e) => setEditing({ ...editing, priceFrom: e.target.value })}
                placeholder="Price from"
                className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
              <input
                type="number"
                value={editing.priceTo}
                onChange={(e) => setEditing({ ...editing, priceTo: e.target.value })}
                placeholder="Price to (range)"
                className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
            <input
              value={editing.pricingNote}
              onChange={(e) => setEditing({ ...editing, pricingNote: e.target.value })}
              placeholder="Pricing note (e.g. Tailored to scope — request a custom quote)"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
          </div>

          {/* SEO & Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">SEO Title</label>
              <input
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Meta Description</label>
              <input
                value={editing.metaDescription}
                onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-silver">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} />
              Feature on homepage
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={editing.showInquiryForm} onChange={(e) => setEditing({ ...editing, showInquiryForm: e.target.checked })} />
              Show inquiry form on detail page
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-4 py-2 text-xs text-silver cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
              {pending ? "Saving..." : "Save Service"}
            </button>
          </div>
        </form>
      )}

      {/* Services Table */}
      <div className="rounded-2xl glass-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] text-steel uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Service</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => start(async () => { await moveServiceOrderAction(s.id, "up"); router.refresh(); })}
                      className="px-1.5 py-0.5 rounded border border-white/10 hover:border-gold cursor-pointer"
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => start(async () => { await moveServiceOrderAction(s.id, "down"); router.refresh(); })}
                      className="px-1.5 py-0.5 rounded border border-white/10 hover:border-gold cursor-pointer"
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-silver">{s.name}</p>
                  <p className="text-[11px] text-steel">/{s.slug}</p>
                </td>
                <td className="py-3 px-4 text-steel">{s.category?.name ?? "—"}</td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() =>
                      start(async () => {
                        await toggleServiceStatusAction(s.id, s.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED");
                        router.refresh();
                      })
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                      s.status === "PUBLISHED"
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                        : "bg-white/5 text-steel border border-white/10"
                    }`}
                  >
                    {s.status}
                  </button>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                  <button type="button" onClick={() => openEdit(s)} className="text-gold hover:underline cursor-pointer">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${s.name}"?`)) {
                        start(async () => {
                          await deleteServiceAction(s.id);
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
