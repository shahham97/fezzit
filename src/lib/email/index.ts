import "server-only";
import { Resend } from "resend";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/hosts";
import { DEFAULT_TEMPLATES, type TemplateKey } from "@/lib/email/defaults";

export type EmailVars = Record<string, string>;

const MAX_ATTEMPTS = 5;
const BACKOFF_MIN = [5, 30, 120, 720]; // minutes between retries

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function renderTemplate(tpl: string, vars: EmailVars, html: boolean): string {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => {
    const v = vars[k] ?? "";
    return html ? escapeHtml(v) : v;
  });
}

export async function getTemplate(key: TemplateKey) {
  const row = await db.emailTemplate.findUnique({ where: { key } });
  const d = DEFAULT_TEMPLATES[key];
  return row ?? { key, name: d.name, subject: d.subject, html: d.html, text: d.text };
}

export async function emailConfig() {
  const s = await getSettings("email");
  const g = await getSettings("general");
  const e = env();
  const fromEmail = s.fromEmail || e.RESEND_FROM_EMAIL || "";
  const from = fromEmail.includes("<") ? fromEmail : fromEmail ? `${s.fromName || g.legalName} <${fromEmail}>` : "";
  return {
    configured: Boolean(e.RESEND_API_KEY) && Boolean(from),
    hasApiKey: Boolean(e.RESEND_API_KEY),
    from,
    adminRecipient: s.adminRecipient || e.ADMIN_NOTIFICATION_EMAIL || g.email,
    replyTo: s.replyTo || g.email,
  };
}

export async function baseVars(): Promise<EmailVars> {
  const g = await getSettings("general");
  return {
    companyName: g.legalName,
    siteUrl: siteUrl(),
    year: String(new Date().getFullYear()),
    contactEmail: g.email,
  };
}

/** Attempt delivery of a logged email. Never throws. */
export async function deliver(logId: string): Promise<void> {
  const log = await db.emailLog.findUnique({ where: { id: logId } });
  if (!log || log.status === "SENT") return;
  const cfg = await emailConfig();
  if (!cfg.configured) {
    await db.emailLog.update({
      where: { id: logId },
      data: {
        status: "SKIPPED",
        error: cfg.hasApiKey ? "Sender address not configured." : "RESEND_API_KEY is not configured — email not sent.",
      },
    });
    return;
  }
  const attempts = log.attempts + 1;
  try {
    const resend = new Resend(env().RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: cfg.from,
      to: [log.to],
      subject: log.subject,
      html: log.html,
      text: log.text,
      replyTo: log.replyTo ?? undefined,
    });
    if (error) throw new Error(`${error.name}: ${error.message}`);
    await db.emailLog.update({
      where: { id: logId },
      data: { status: "SENT", providerId: data?.id ?? null, attempts, sentAt: new Date(), error: null, nextAttemptAt: null },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const delay = BACKOFF_MIN[Math.min(attempts - 1, BACKOFF_MIN.length - 1)];
    await db.emailLog.update({
      where: { id: logId },
      data: {
        status: "FAILED",
        attempts,
        error: message.slice(0, 1000),
        nextAttemptAt: attempts < MAX_ATTEMPTS ? new Date(Date.now() + delay * 60_000) : null,
      },
    });
  }
}

/** Render, persist and attempt to send. The log row is written first so nothing is lost. */
export async function queueEmail(opts: {
  template: TemplateKey;
  to: string;
  vars: EmailVars;
  replyTo?: string;
  submissionId?: string;
}): Promise<string> {
  const tpl = await getTemplate(opts.template);
  const vars = { ...(await baseVars()), ...opts.vars };
  const log = await db.emailLog.create({
    data: {
      templateKey: opts.template,
      to: opts.to,
      subject: renderTemplate(tpl.subject, vars, false).slice(0, 255),
      html: renderTemplate(tpl.html, vars, true),
      text: renderTemplate(tpl.text, vars, false),
      replyTo: opts.replyTo ?? (await emailConfig()).replyTo,
      submissionId: opts.submissionId,
    },
  });
  await deliver(log.id);
  return log.id;
}

/** Called by the cron route: retries FAILED emails whose backoff has elapsed. */
export async function retryDueEmails(limit = 20): Promise<number> {
  const due = await db.emailLog.findMany({
    where: { status: "FAILED", attempts: { lt: MAX_ATTEMPTS }, nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: "asc" },
    take: limit,
    select: { id: true },
  });
  for (const { id } of due) await deliver(id);
  return due.length;
}
