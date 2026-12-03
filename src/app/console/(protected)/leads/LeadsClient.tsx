"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { LeadStatus } from "@prisma/client";
import { formatDate, formatDateTime } from "@/lib/utils";
import { addLeadNoteAction, setLeadFollowUpAction, updateLeadStatusAction } from "./actions";

const STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];

type LeadItem = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  company: string | null;
  serviceName: string | null;
  budget: string | null;
  status: LeadStatus;
  followUpAt: string | null;
  source: string | null;
  createdAt: string;
  submissionMessage: string | null;
  notes: Array<{ id: string; body: string; authorName: string; createdAt: string }>;
  activities: Array<{ id: string; type: string; message: string | null; actorName: string | null; createdAt: string }>;
};

export default function LeadsClient({ leads, initialId }: { leads: LeadItem[]; initialId?: string }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(initialId ?? leads[0]?.id ?? null);
  const [noteText, setNoteText] = useState("");
  const [pending, start] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter && l.status !== statusFilter) return false;
      if (q && !l.fullName.toLowerCase().includes(q) && !l.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [leads, statusFilter, search]);

  const active = leads.find((l) => l.id === activeId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">CRM Pipeline</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Leads Management</h1>
        </div>
        <a
          href="/api/admin/export/leads"
          className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90"
        >
          Export Leads CSV
        </a>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("")}
          className={`rounded-full px-3 py-1 text-xs border cursor-pointer ${
            !statusFilter ? "border-gold bg-gold/15 text-gold" : "border-white/12 text-steel"
          }`}
        >
          All ({leads.length})
        </button>
        {STATUSES.map((st) => {
          const count = leads.filter((l) => l.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1 text-xs border cursor-pointer ${
                statusFilter === st ? "border-gold bg-gold/15 text-gold" : "border-white/12 text-steel"
              }`}
            >
              {st.replace("_", " ")} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leads List */}
        <div className="lg:col-span-5 space-y-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads..."
            className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
          />
          <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="rounded-xl glass-panel p-6 text-center text-xs text-steel">No leads found.</div>
            ) : (
              filtered.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setActiveId(l.id)}
                  className={`w-full text-left rounded-xl p-4 border transition cursor-pointer ${
                    activeId === l.id
                      ? "bg-midnight border-gold/50"
                      : "glass-panel border-white/[0.08] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm text-silver truncate">{l.fullName}</p>
                    <span className="rounded bg-gold/15 px-2 py-0.5 text-[10px] font-medium text-gold">
                      {l.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-steel truncate mt-0.5">{l.email}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-steel">
                    <span className="truncate">{l.serviceName ?? "General"}</span>
                    <span className="text-gold shrink-0">{l.budget ?? "—"}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Selected Lead Detail */}
        <div className="lg:col-span-7">
          {!active ? (
            <div className="rounded-2xl glass-panel p-10 text-center text-xs text-steel">
              Select a lead to view details, notes and activity history.
            </div>
          ) : (
            <div className="rounded-2xl glass-panel p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-silver">{active.fullName}</h2>
                  <p className="text-xs text-steel mt-0.5">
                    {active.email} {active.phone ? `· ${active.phone}` : ""}
                  </p>
                  <p className="text-[11px] text-steel mt-1">
                    Created {formatDateTime(active.createdAt)} · Source: {active.source ?? "Website"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={active.status}
                    disabled={pending}
                    onChange={(e) =>
                      start(async () => {
                        await updateLeadStatusAction(active.id, e.target.value as LeadStatus);
                        router.refresh();
                      })
                    }
                    className="rounded-lg bg-obsidian border border-gold/40 px-3 py-1.5 text-xs text-gold font-medium"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-obsidian text-silver">
                        {st.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-obsidian p-3 border border-white/10">
                  <p className="text-steel">Service</p>
                  <p className="mt-1 text-silver font-medium">{active.serviceName ?? "—"}</p>
                </div>
                <div className="rounded-lg bg-obsidian p-3 border border-white/10">
                  <p className="text-steel">Estimated Budget</p>
                  <p className="mt-1 text-gold font-medium">{active.budget ?? "—"}</p>
                </div>
                <div className="rounded-lg bg-obsidian p-3 border border-white/10">
                  <label className="block text-steel mb-1">Follow-up Date</label>
                  <input
                    type="date"
                    defaultValue={active.followUpAt ? active.followUpAt.slice(0, 10) : ""}
                    onChange={(e) =>
                      start(async () => {
                        await setLeadFollowUpAction(active.id, e.target.value);
                        router.refresh();
                      })
                    }
                    className="w-full bg-transparent text-xs text-silver focus:outline-none"
                  />
                </div>
              </div>

              {active.submissionMessage && (
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wider text-steel">Original Inquiry Brief</p>
                  <div className="rounded-lg bg-obsidian p-4 border border-white/10 text-xs text-silver/90 whitespace-pre-wrap">
                    {active.submissionMessage}
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider text-gold">Internal Notes</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteText.trim()) return;
                    start(async () => {
                      await addLeadNoteAction(active.id, noteText);
                      setNoteText("");
                      router.refresh();
                    });
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add a call note, proposal update, or next step..."
                    className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
                  />
                  <button
                    type="submit"
                    disabled={pending}
                    className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian cursor-pointer"
                  >
                    Add Note
                  </button>
                </form>

                <div className="space-y-2">
                  {active.notes.map((n) => (
                    <div key={n.id} className="rounded-lg bg-obsidian/70 border border-white/[0.08] p-3 text-xs">
                      <p className="text-silver/90 whitespace-pre-wrap">{n.body}</p>
                      <p className="mt-1.5 text-[10px] text-steel">
                        {n.authorName} · {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <p className="text-xs uppercase tracking-wider text-steel">Activity History</p>
                <ul className="space-y-1.5 text-xs">
                  {active.activities.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 text-steel">
                      <span className="text-silver/80">{a.message}</span>
                      <span className="shrink-0 text-[10px]">{formatDate(a.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
