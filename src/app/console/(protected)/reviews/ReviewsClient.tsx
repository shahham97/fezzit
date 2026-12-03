"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Review } from "@prisma/client";
import { deleteReviewAction, saveReviewAction } from "./actions";

const EMPTY = {
  id: undefined as string | undefined,
  clientName: "",
  initials: "",
  company: "",
  role: "",
  country: "",
  rating: 5,
  body: "",
  status: "APPROVED" as "PENDING" | "APPROVED" | "REJECTED",
  isPublished: false,
  isFeatured: false,
  isSample: false,
  permissionConfirmed: false,
};

export default function ReviewsClient({ reviews }: { reviews: Review[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<typeof EMPTY | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Social Proof</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Reviews Management</h1>
          <p className="text-xs text-steel mt-1">
            Reviews flagged as Sample / Demo are automatically hidden in production. Only publish authentic, permissioned client feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY })}
          className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian cursor-pointer"
        >
          + Add Review
        </button>
      </div>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await saveReviewAction(editing);
              if (!res.ok) setMsg(res.error ?? "Failed to save.");
              else {
                setEditing(null);
                setMsg("Review saved.");
                router.refresh();
              }
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4 border border-gold/30"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Client Name *"
              value={editing.clientName}
              onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
            <input
              placeholder="Initials (auto if blank)"
              maxLength={4}
              value={editing.initials}
              onChange={(e) => setEditing({ ...editing, initials: e.target.value })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
            <input
              placeholder="Country (e.g. Australia)"
              value={editing.country}
              onChange={(e) => setEditing({ ...editing, country: e.target.value })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              placeholder="Company"
              value={editing.company}
              onChange={(e) => setEditing({ ...editing, company: e.target.value })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <input
              placeholder="Role"
              value={editing.role}
              onChange={(e) => setEditing({ ...editing, role: e.target.value })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <select
              value={editing.rating}
              onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            >
              {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} Stars</option>)}
            </select>
            <select
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as typeof editing.status })}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            >
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
          <textarea
            required
            rows={3}
            placeholder="Client review text *"
            value={editing.body}
            onChange={(e) => setEditing({ ...editing, body: e.target.value })}
            className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
          />
          <div className="flex flex-wrap gap-5 text-xs text-silver">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={editing.isPublished} onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })} />
              Published
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} />
              Featured on homepage
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={editing.permissionConfirmed} onChange={(e) => setEditing({ ...editing, permissionConfirmed: e.target.checked })} />
              Client permission confirmed
            </label>
            <label className="flex items-center gap-2 text-amber-300">
              <input type="checkbox" checked={editing.isSample} onChange={(e) => setEditing({ ...editing, isSample: e.target.checked })} />
              Sample / Demo placeholder
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-4 py-2 text-xs text-silver cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
              Save Review
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-2xl glass-panel p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-xs font-semibold text-gold">
                  {r.initials}
                </div>
                <div>
                  <p className="text-sm font-medium text-silver">{r.clientName}</p>
                  <p className="text-[11px] text-steel">{[r.company, r.country].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {r.isSample && (
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-300">SAMPLE</span>
                )}
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-silver">{r.status}</span>
              </div>
            </div>
            <p className="text-xs text-silver/85 leading-relaxed">&ldquo;{r.body}&rdquo;</p>
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
              <span className="text-gold">{"★".repeat(r.rating)} · {r.isPublished ? "Published" : "Hidden"}</span>
              <div className="space-x-3">
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: r.id,
                      clientName: r.clientName,
                      initials: r.initials,
                      company: r.company ?? "",
                      role: r.role ?? "",
                      country: r.country ?? "",
                      rating: r.rating,
                      body: r.body,
                      status: r.status,
                      isPublished: r.isPublished,
                      isFeatured: r.isFeatured,
                      isSample: r.isSample,
                      permissionConfirmed: r.permissionConfirmed,
                    })
                  }
                  className="text-gold hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Delete this review?")) {
                      start(async () => {
                        await deleteReviewAction(r.id);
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
