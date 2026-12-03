import { db } from "@/lib/db";
import { emailConfig, getTemplate } from "@/lib/email";
import { TEMPLATE_KEYS } from "@/lib/email/defaults";
import { getSettings } from "@/lib/settings";
import EmailClient from "./EmailClient";

export const dynamic = "force-dynamic";

export default async function AdminEmailPage() {
  const [cfg, settings, templates, logs] = await Promise.all([
    emailConfig(),
    getSettings("email"),
    Promise.all(TEMPLATE_KEYS.map((k) => getTemplate(k))),
    db.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  return (
    <EmailClient
      status={{
        configured: cfg.configured,
        hasApiKey: cfg.hasApiKey,
        resolvedFrom: cfg.from,
        resolvedAdmin: cfg.adminRecipient,
      }}
      config={settings}
      templates={templates.map((t, i) => ({
        key: TEMPLATE_KEYS[i],
        name: t.name,
        subject: t.subject,
        html: t.html,
        text: t.text,
      }))}
      logs={logs.map((l) => ({
        id: l.id,
        templateKey: l.templateKey,
        to: l.to,
        subject: l.subject,
        status: l.status,
        error: l.error,
        attempts: l.attempts,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
