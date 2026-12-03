"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@prisma/client";
import {
  deleteProjectAction,
  moveProjectOrderAction,
  previewWebsiteImportAction,
  saveProjectAction,
  toggleProjectFieldAction,
} from "./actions";

type DraftProject = {
  id?: string;
  url: string;
  title: string;
  description: string;
  logoUrl: string;
  faviconUrl: string;
  ogImageUrl: string;
  themePrimary: string;
  themeSecondary: string;
  themeBackground: string;
  themeForeground: string;
  importStatus: "PENDING" | "SUCCESS" | "PARTIAL" | "FAILED" | "MANUAL";
  isFeatured: boolean;
  status: "DRAFT" | "PUBLISHED";
};

const DEFAULT_DRAFT: DraftProject = {
  url: "",
  title: "",
  description: "",
  logoUrl: "",
  faviconUrl: "",
  ogImageUrl: "",
  themePrimary: "#C6A875",
  themeSecondary: "#788C9B",
  themeBackground: "#151C26",
  themeForeground: "#E8E9EC",
  importStatus: "MANUAL",
  isFeatured: false,
  status: "PUBLISHED",
};

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const [urlInput, setUrlInput] = useState("");
  const [draft, setDraft] = useState<DraftProject | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function runImport(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setMsg(null);
    setWarnings([]);
    start(async () => {
      const res = await previewWebsiteImportAction(urlInput);
      if (res.ok) {
        setDraft({
          url: res.data.url,
          title: res.data.title,
          description: res.data.description,
          logoUrl: res.data.logoUrl,
          faviconUrl: res.data.faviconUrl,
          ogImageUrl: res.data.ogImageUrl,
          themePrimary: res.data.themePrimary,
          themeSecondary: res.data.themeSecondary,
          themeBackground: res.data.themeBackground,
          themeForeground: res.data.themeForeground,
          importStatus: res.data.importStatus,
          isFeatured: false,
          status: "PUBLISHED",
        });
        setWarnings(res.data.warnings);
      } else {
        setMsg(`${res.error} — You can fill in the details manually below.`);
        setDraft({
          ...DEFAULT_DRAFT,
          url: res.fallback.url || urlInput,
          title: res.fallback.host || "",
          importStatus: "MANUAL",
        });
      }
    });
  }

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
    if (json.ok && json.url) setDraft({ ...draft, logoUrl: json.url });
    else setMsg(json.error ?? "Upload failed.");
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    start(async () => {
      const res = await saveProjectAction(draft);
      if (!res.ok) setMsg(res.error ?? "Could not save project.");
      else {
        setDraft(null);
        setUrlInput("");
        setWarnings([]);
        setMsg("Project saved and synced to the public website.");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold">Portfolio</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Our Projects Management</h1>
        <p className="text-xs text-steel mt-1">
          Paste any public website URL to automatically extract its logo, metadata, and brand palette server-side with SSRF protection.
        </p>
      </div>

      {/* Automatic URL Importer Bar */}
      <form onSubmit={runImport} className="rounded-2xl glass-panel p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example-client-website.com"
          className="flex-1 rounded-lg bg-obsidian border border-white/12 px-4 py-2.5 text-sm text-silver focus:outline-none focus:border-gold"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60 cursor-pointer shrink-0"
        >
          {pending ? "Fetching website..." : "Import Website"}
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft({ ...DEFAULT_DRAFT });
            setMsg(null);
            setWarnings([]);
          }}
          className="rounded-lg border border-white/15 px-4 py-2.5 text-xs text-silver hover:border-gold/50 cursor-pointer shrink-0"
        >
          Manual Entry
        </button>
      </form>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}
      {warnings.length > 0 && (
        <div className="rounded-lg border border-amber-400/30 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200 space-y-1">
          {warnings.map((w) => <p key={w}>• {w}</p>)}
        </div>
      )}

      {/* Preview + Edit Panel */}
      {draft && (
        <form onSubmit={save} className="rounded-2xl glass-panel p-6 border border-gold/30 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-silver">
                {draft.id ? "Edit Project" : "Preview & Customize Imported Project"}
              </h2>
              <button type="button" onClick={() => setDraft(null)} className="text-xs text-steel hover:text-silver cursor-pointer">
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-steel mb-1">Project Title *</label>
                <input
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
                />
              </div>
              <div>
                <label className="block text-xs text-steel mb-1">Website URL *</label>
                <input
                  required
                  type="url"
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-steel mb-1">Description</label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>

            <div>
              <label className="block text-xs text-steel mb-1">Logo URL (or upload replacement)</label>
              <div className="flex gap-2">
                <input
                  value={draft.logoUrl}
                  onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                  placeholder="/media/... or https://..."
                  className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
                />
                <label className="rounded-lg border border-white/15 px-3 py-2 text-xs text-silver hover:border-gold cursor-pointer">
                  Upload
                  <input type="file" accept="image/*" onChange={uploadLogo} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ["themePrimary", "Primary"],
                  ["themeSecondary", "Secondary"],
                  ["themeBackground", "Card BG"],
                  ["themeForeground", "Text"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[11px] text-steel mb-1">{label}</label>
                  <div className="flex items-center gap-1.5 rounded-lg bg-obsidian border border-white/12 px-2 py-1">
                    <input
                      type="color"
                      value={draft[field]}
                      onChange={(e) => setDraft({ ...draft, [field]: e.target.value.toUpperCase() })}
                      className="h-6 w-6 bg-transparent cursor-pointer"
                    />
                    <input
                      value={draft[field]}
                      onChange={(e) => setDraft({ ...draft, [field]: e.target.value.toUpperCase() })}
                      className="w-full bg-transparent text-[11px] font-mono text-silver focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs">
              <label className="flex items-center gap-2 text-silver">
                <input
                  type="checkbox"
                  checked={draft.status === "PUBLISHED"}
                  onChange={(e) => setDraft({ ...draft, status: e.target.checked ? "PUBLISHED" : "DRAFT" })}
                />
                Publish immediately
              </label>
              <label className="flex items-center gap-2 text-silver">
                <input
                  type="checkbox"
                  checked={draft.isFeatured}
                  onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })}
                />
                Feature on homepage
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDraft(null)} className="rounded-lg border border-white/15 px-4 py-2 text-xs text-silver cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
                {pending ? "Saving..." : "Save Project"}
              </button>
            </div>
          </div>

          {/* Live Card Preview */}
          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs uppercase tracking-wider text-gold">Live Card Preview</p>
            <div
              className="relative rounded-2xl p-6 border overflow-hidden"
              style={{
                background: `linear-gradient(150deg, ${draft.themeBackground} 0%, #0B0F16 100%)`,
                borderColor: `${draft.themePrimary}40`,
                color: draft.themeForeground,
              }}
            >
              <div
                className="absolute inset-x-0 top-0 h-[2px]"
                style={{ background: `linear-gradient(90deg, ${draft.themePrimary}, ${draft.themeSecondary})` }}
              />
              <div className="flex items-center justify-between gap-3">
                <div
                  className="h-14 max-w-[190px] min-w-[56px] rounded-xl px-3 py-2 flex items-center justify-center border overflow-hidden"
                  style={{ backgroundColor: "rgba(255,255,255,0.08)", borderColor: `${draft.themePrimary}45` }}
                >
                  {draft.logoUrl || draft.faviconUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={draft.logoUrl || draft.faviconUrl} alt="" className="max-h-10 w-auto max-w-[164px] object-contain" />
                  ) : (
                    <span className="font-display text-lg font-semibold" style={{ color: draft.themePrimary }}>
                      {(draft.title || "P").slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <span
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold border shrink-0"
                  style={{ borderColor: `${draft.themePrimary}60`, color: draft.themePrimary }}
                >
                  Visit live ↗
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold">{draft.title || "Project Title"}</h3>
              <p className="mt-2 text-sm opacity-80 line-clamp-3">
                {draft.description || "Project description will appear here."}
              </p>
              <div className="mt-6 pt-3 border-t border-white/10 text-xs opacity-70 truncate">
                {draft.url || "https://example.com"}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Existing Projects List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl p-5 border flex flex-col justify-between gap-4"
            style={{
              background: `linear-gradient(155deg, ${p.themeBackground} 0%, #0B0F16 100%)`,
              borderColor: `${p.themePrimary}35`,
            }}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-lg bg-obsidian/80 border border-white/10 flex items-center justify-center p-1.5 shrink-0">
                    {p.logoUrl || p.faviconUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={(p.logoUrl || p.faviconUrl)!} alt="" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="font-display font-semibold" style={{ color: p.themePrimary }}>
                        {p.title.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-silver truncate">{p.title}</h3>
                    <p className="text-[11px] text-steel truncate">{p.host}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    p.status === "PUBLISHED" ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-steel"
                  }`}
                >
                  {p.status}
                </span>
              </div>
              {p.description && <p className="text-xs text-silver/80 line-clamp-2">{p.description}</p>}
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => start(async () => { await moveProjectOrderAction(p.id, "up"); router.refresh(); })}
                  className="px-1.5 py-0.5 rounded border border-white/15 text-silver cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => start(async () => { await moveProjectOrderAction(p.id, "down"); router.refresh(); })}
                  className="px-1.5 py-0.5 rounded border border-white/15 text-silver cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    start(async () => {
                      await toggleProjectFieldAction(p.id, { isFeatured: !p.isFeatured });
                      router.refresh();
                    })
                  }
                  className={`px-2 py-0.5 rounded border cursor-pointer ${
                    p.isFeatured ? "border-gold text-gold" : "border-white/15 text-steel"
                  }`}
                >
                  {p.isFeatured ? "★ Featured" : "Feature"}
                </button>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    start(async () => {
                      await toggleProjectFieldAction(p.id, { status: p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" });
                      router.refresh();
                    })
                  }
                  className="text-silver hover:text-gold cursor-pointer"
                >
                  {p.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      id: p.id,
                      url: p.url,
                      title: p.title,
                      description: p.description ?? "",
                      logoUrl: p.logoUrl ?? "",
                      faviconUrl: p.faviconUrl ?? "",
                      ogImageUrl: p.ogImageUrl ?? "",
                      themePrimary: p.themePrimary,
                      themeSecondary: p.themeSecondary,
                      themeBackground: p.themeBackground,
                      themeForeground: p.themeForeground,
                      importStatus: p.importStatus,
                      isFeatured: p.isFeatured,
                      status: p.status,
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
                        await deleteProjectAction(p.id);
                        router.refresh();
                      });
                    }
                  }}
                  className="text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
