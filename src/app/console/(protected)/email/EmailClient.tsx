"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TemplateKey } from "@/lib/email/defaults";
import { formatDateTime } from "@/lib/utils";
import {
  resetEmailTemplateAction,
  retryEmailLogAction,
  saveEmailConfigAction,
  saveEmailTemplateAction,
  sendTestEmailAction,
} from "./actions";

type TemplateItem = { key: TemplateKey; name: string; subject: string; html: string; text: string };
type LogItem = {
  id: string;
  templateKey: string;
  to: string;
  subject: string;
  status: string;
  error: string | null;
  attempts: number;
  createdAt: string;
};

export default function EmailClient({
  status,
  config,
  templates,
  logs,
}: {
  status: { configured: boolean; hasApiKey: boolean; resolvedFrom: string; resolvedAdmin: string };
  config: { fromName: string; fromEmail: string; adminRecipient: string; replyTo: string };
  templates: TemplateItem[];
  logs: LogItem[];
}) {
  const router = useRouter();
  const [cfg, setCfg] = useState(config);
  const [activeKey, setActiveKey] = useState<TemplateKey>(templates[0].key);
  const activeTpl = templates.find((t) => t.key === activeKey) ?? templates[0];
  const [subject, setSubject] = useState(activeTpl.subject);
  const [html, setHtml] = useState(activeTpl.html);
  const [text, setText] = useState(activeTpl.text);
  const [testTo, setTestTo] = useState(status.resolvedAdmin);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const switchTpl = (k: TemplateKey) => {
    const t = templates.find((x) => x.key === k);
    if (!t) return;
    setActiveKey(k);
    setSubject(t.subject);
    setHtml(t.html);
    setText(t.text);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold">Automation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Email &amp; Resend Management</h1>
      </div>

      {/* Resend Status Banner */}
      <div
        className={`rounded-2xl p-5 border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          status.configured
            ? "border-emerald-400/35 bg-emerald-950/25 text-emerald-200"
            : "border-amber-400/35 bg-amber-950/25 text-amber-200"
        }`}
      >
        <div className="space-y-1">
          <p className="font-semibold text-sm">
            {status.configured ? "Resend is configured and active" : "Resend API key not configured yet"}
          </p>
          <p className="opacity-85">
            {status.configured
              ? `Sending from ${status.resolvedFrom} · Admin notifications → ${status.resolvedAdmin}`
              : "Set RESEND_API_KEY and a verified RESEND_FROM_EMAIL in your environment variables to activate live delivery. Until then, emails are logged safely below and can be retried once connected."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
            placeholder="test@email.com"
            className="rounded-lg bg-obsidian border border-white/15 px-3 py-1.5 text-xs text-silver"
          />
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await sendTestEmailAction(testTo);
                setMsg("Test email queued. Check the delivery log below.");
                router.refresh();
              })
            }
            className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-semibold text-obsidian cursor-pointer"
          >
            Send Test
          </button>
        </div>
      </div>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}

      {/* Sender Settings */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            await saveEmailConfigAction(cfg);
            setMsg("Email sender configuration saved.");
            router.refresh();
          });
        }}
        className="rounded-2xl glass-panel p-6 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-silver">Sender &amp; Notification Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-steel mb-1">Sender Display Name</label>
            <input
              value={cfg.fromName}
              onChange={(e) => setCfg({ ...cfg, fromName: e.target.value })}
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-silver"
            />
          </div>
          <div>
            <label className="block text-steel mb-1">Sender Email (blank = RESEND_FROM_EMAIL env)</label>
            <input
              value={cfg.fromEmail}
              onChange={(e) => setCfg({ ...cfg, fromEmail: e.target.value })}
              placeholder="hello@hammadsaif.tech"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-silver"
            />
          </div>
          <div>
            <label className="block text-steel mb-1">Admin Notification Recipient</label>
            <input
              value={cfg.adminRecipient}
              onChange={(e) => setCfg({ ...cfg, adminRecipient: e.target.value })}
              placeholder="developerforhirre@gmail.com"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-silver"
            />
          </div>
          <div>
            <label className="block text-steel mb-1">Reply-To Address</label>
            <input
              value={cfg.replyTo}
              onChange={(e) => setCfg({ ...cfg, replyTo: e.target.value })}
              placeholder="developerforhirre@gmail.com"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-silver"
            />
          </div>
        </div>
        <button type="submit" disabled={pending} className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian cursor-pointer">
          Save Sender Settings
        </button>
      </form>

      {/* Templates Editor */}
      <div className="rounded-2xl glass-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {templates.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTpl(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs border cursor-pointer ${
                  activeKey === t.key ? "border-gold bg-gold/15 text-gold" : "border-white/12 text-steel"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              start(async () => {
                await resetEmailTemplateAction(activeKey);
                setMsg("Template reset to default.");
                router.refresh();
              })
            }
            className="text-xs text-steel hover:text-silver cursor-pointer"
          >
            Reset to default
          </button>
        </div>

        <p className="text-[11px] text-steel">
          Placeholders: <code>{"{{firstName}} {{name}} {{email}} {{phone}} {{service}} {{budget}} {{message}} {{submittedAt}} {{adminLink}}"}</code>
        </p>

        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject"
          className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-steel mb-1">HTML Template</label>
            <textarea
              rows={10}
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              className="w-full rounded-lg bg-obsidian border border-white/12 p-3 text-xs font-mono text-silver"
            />
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Plain-Text Alternative</label>
            <textarea
              rows={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-lg bg-obsidian border border-white/12 p-3 text-xs font-mono text-silver"
            />
          </div>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveEmailTemplateAction(activeKey, subject, html, text);
              setMsg("Template saved.");
              router.refresh();
            })
          }
          className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer"
        >
          Save Template
        </button>
      </div>

      {/* Delivery Logs */}
      <div className="rounded-2xl glass-panel overflow-x-auto">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h2 className="font-display text-base font-semibold text-silver">Email Delivery Logs</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] text-steel uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Template</th>
              <th className="py-3 px-4">Recipient</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Error / Note</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-steel">No emails logged yet.</td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 text-steel whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                  <td className="py-3 px-4 text-silver">{l.templateKey}</td>
                  <td className="py-3 px-4 text-silver">{l.to}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        l.status === "SENT"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : l.status === "FAILED"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {l.status} ({l.attempts})
                    </span>
                  </td>
                  <td className="py-3 px-4 text-steel max-w-xs truncate">{l.error ?? "—"}</td>
                  <td className="py-3 px-4 text-right">
                    {l.status !== "SENT" && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            await retryEmailLogAction(l.id);
                            router.refresh();
                          })
                        }
                        className="text-gold hover:underline cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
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
