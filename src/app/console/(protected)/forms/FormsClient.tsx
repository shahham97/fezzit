"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/lib/utils";
import { saveFormBudgetSettingsAction, updateSubmissionStatusAction } from "./actions";

type SubmissionRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  serviceName: string | null;
  budget: string | null;
  message: string | null;
  status: "NEW" | "REVIEWED" | "SPAM" | "ARCHIVED";
  sourcePage: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  createdAt: string;
  lead: { id: string; status: string } | null;
};

export default function FormsClient({
  submissions,
  initialSelectedId,
  formSettings,
}: {
  submissions: SubmissionRow[];
  initialSelectedId?: string;
  formSettings: { currency: string; budgetOptions: string[]; successMessage: string };
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [budgetFilter, setBudgetFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [showConfig, setShowConfig] = useState(false);

  const [currency, setCurrency] = useState(formSettings.currency);
  const [optionsText, setOptionsText] = useState(formSettings.budgetOptions.join("\n"));
  const [successMsg, setSuccessMsg] = useState(formSettings.successMessage);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const services = useMemo(
    () => Array.from(new Set(submissions.map((s) => s.serviceName).filter((x): x is string => Boolean(x)))),
    [submissions],
  );
  const budgets = useMemo(
    () => Array.from(new Set(submissions.map((s) => s.budget).filter((x): x is string => Boolean(x)))),
    [submissions],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (q && !s.fullName.toLowerCase().includes(q) && !s.email.toLowerCase().includes(q)) return false;
      if (serviceFilter && s.serviceName !== serviceFilter) return false;
      if (budgetFilter && s.budget !== budgetFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      return true;
    });
  }, [submissions, search, serviceFilter, budgetFilter, statusFilter]);

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Intake</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Forms &amp; Submissions</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-silver hover:border-gold/50 cursor-pointer"
          >
            {showConfig ? "Hide Budget Config" : "Configure Budgets"}
          </button>
          <a
            href="/api/admin/export/submissions"
            className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90"
          >
            Export CSV
          </a>
        </div>
      </div>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}

      {showConfig && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await saveFormBudgetSettingsAction(currency, optionsText, successMsg);
              if (!res.ok) setMsg(res.error ?? "Failed to update form settings.");
              else {
                setMsg("Form currency and budget ranges updated.");
                setShowConfig(false);
                router.refresh();
              }
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4 border border-gold/30"
        >
          <h2 className="font-display text-base font-semibold text-silver">Inquiry Form Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Currency Code</label>
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                maxLength={3}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-steel mb-1">Budget Ranges (one per line)</label>
              <textarea
                rows={4}
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Success Message</label>
            <input
              value={successMsg}
              onChange={(e) => setSuccessMsg(e.target.value)}
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={pending} className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian cursor-pointer">
              Save Form Settings
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="rounded-xl glass-panel p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
        />
        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
        >
          <option value="">All Services</option>
          {services.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={budgetFilter}
          onChange={(e) => setBudgetFilter(e.target.value)}
          className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
        >
          <option value="">All Budgets</option>
          {budgets.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
        >
          <option value="">All Statuses</option>
          <option value="NEW">New</option>
          <option value="REVIEWED">Reviewed</option>
          <option value="SPAM">Spam</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {/* Selected Detail Drawer */}
      {selected && (
        <div className="rounded-2xl glass-panel p-6 border border-gold/30 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-gold uppercase tracking-wider">Submission Details</p>
              <h2 className="font-display text-xl font-semibold text-silver">{selected.fullName}</h2>
              <p className="text-xs text-steel">{selected.email} · {selected.phone ?? "No phone"}</p>
            </div>
            <div className="flex items-center gap-2">
              {selected.lead && (
                <Link href={`/leads?id=${selected.lead.id}`} className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-obsidian">
                  Open Linked Lead ({selected.lead.status})
                </Link>
              )}
              <button type="button" onClick={() => setSelectedId(null)} className="text-xs text-steel hover:text-silver cursor-pointer">
                Close
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-obsidian p-3 border border-white/10">
              <p className="text-steel">Service</p>
              <p className="mt-1 text-silver font-medium">{selected.serviceName ?? "—"}</p>
            </div>
            <div className="rounded-lg bg-obsidian p-3 border border-white/10">
              <p className="text-steel">Budget</p>
              <p className="mt-1 text-silver font-medium">{selected.budget ?? "—"}</p>
            </div>
            <div className="rounded-lg bg-obsidian p-3 border border-white/10">
              <p className="text-steel">Source Page</p>
              <p className="mt-1 text-silver font-medium truncate">{selected.sourcePage ?? "—"}</p>
            </div>
            <div className="rounded-lg bg-obsidian p-3 border border-white/10">
              <p className="text-steel">Submitted</p>
              <p className="mt-1 text-silver font-medium">{formatDateTime(selected.createdAt)}</p>
            </div>
          </div>
          <div className="rounded-lg bg-obsidian p-4 border border-white/10 text-sm text-silver/90 whitespace-pre-wrap">
            {selected.message || "No project description provided."}
          </div>
        </div>
      )}

      {/* Submissions Table */}
      <div className="rounded-2xl glass-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] text-steel uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Service</th>
              <th className="py-3 px-4">Budget</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-steel">No submissions match your filters.</td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4">
                    <p className="font-medium text-silver">{s.fullName}</p>
                    <p className="text-[11px] text-steel">{s.email}</p>
                  </td>
                  <td className="py-3 px-4 text-steel whitespace-nowrap">{s.phone ?? "—"}</td>
                  <td className="py-3 px-4 text-silver/90">{s.serviceName ?? "—"}</td>
                  <td className="py-3 px-4 text-gold whitespace-nowrap">{s.budget ?? "—"}</td>
                  <td className="py-3 px-4 text-steel whitespace-nowrap">{formatDateTime(s.createdAt)}</td>
                  <td className="py-3 px-4">
                    <select
                      value={s.status}
                      onChange={(e) =>
                        start(async () => {
                          await updateSubmissionStatusAction(s.id, e.target.value as SubmissionRow["status"]);
                          router.refresh();
                        })
                      }
                      className="rounded bg-obsidian border border-white/15 px-2 py-1 text-[11px] text-silver"
                    >
                      <option value="NEW">NEW</option>
                      <option value="REVIEWED">REVIEWED</option>
                      <option value="SPAM">SPAM</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setSelectedId(s.id)} className="text-gold hover:underline cursor-pointer">
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
