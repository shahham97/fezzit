"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deliver, queueEmail } from "@/lib/email";
import { DEFAULT_TEMPLATES, type TemplateKey } from "@/lib/email/defaults";
import { saveSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/security";
import { formatDateTime } from "@/lib/utils";

export async function saveEmailConfigAction(input: {
  fromName: string;
  fromEmail: string;
  adminRecipient: string;
  replyTo: string;
}) {
  await requireAdmin();
  await saveSettings("email", {
    fromName: input.fromName.trim(),
    fromEmail: input.fromEmail.trim(),
    adminRecipient: input.adminRecipient.trim(),
    replyTo: input.replyTo.trim(),
  });
  revalidatePath("/console/email");
  return { ok: true };
}

export async function saveEmailTemplateAction(key: TemplateKey, subject: string, html: string, text: string) {
  await requireAdmin();
  const def = DEFAULT_TEMPLATES[key];
  await db.emailTemplate.upsert({
    where: { key },
    create: { key, name: def.name, subject: subject.trim(), html, text },
    update: { subject: subject.trim(), html, text },
  });
  revalidatePath("/console/email");
  return { ok: true };
}

export async function resetEmailTemplateAction(key: TemplateKey) {
  await requireAdmin();
  const def = DEFAULT_TEMPLATES[key];
  await db.emailTemplate.upsert({
    where: { key },
    create: { key, name: def.name, subject: def.subject, html: def.html, text: def.text },
    update: { subject: def.subject, html: def.html, text: def.text },
  });
  revalidatePath("/console/email");
}

export async function sendTestEmailAction(to: string) {
  const admin = await requireAdmin();
  const limit = await rateLimit({ bucket: "test-email", key: admin.id, limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return { ok: false, error: "Test email rate limit reached." };
  const recipient = to.trim() || admin.email;
  await queueEmail({
    template: "CUSTOMER_CONFIRMATION",
    to: recipient,
    vars: {
      firstName: admin.name.split(" ")[0] || "Admin",
      name: admin.name,
      email: recipient,
      phone: "+61 400 000 000",
      service: "Test Email — Website Design & Development",
      budget: "$2,000–$4,000",
      message: "This is a test email triggered from the Fezzit Admin Portal.",
      submittedAt: formatDateTime(new Date()),
    },
  });
  revalidatePath("/console/email");
  return { ok: true };
}

export async function retryEmailLogAction(logId: string) {
  await requireAdmin();
  await deliver(logId);
  revalidatePath("/console/email");
}
