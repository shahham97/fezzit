import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { adminUrl } from "@/lib/hosts";
import { emailConfig, queueEmail } from "@/lib/email";
import { clientIpHash, isSameOriginRequest, rateLimit, userAgent } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/utils";

const inquirySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(160),
  email: z.string().trim().email("Please enter a valid email address.").max(191),
  phone: z.string().trim().min(6, "Please enter a valid phone number.").max(40),
  serviceId: z.string().trim().min(1, "Please select a service."),
  budget: z.string().trim().min(1, "Please select an estimated budget.").max(80),
  message: z.string().trim().max(4000).optional().default(""),
  idempotencyKey: z.string().trim().min(8).max(64),
  website: z.string().optional().default(""), // honeypot
  sourcePage: z.string().trim().max(512).optional(),
  referrer: z.string().trim().max(512).optional(),
  utmSource: z.string().trim().max(120).optional(),
  utmMedium: z.string().trim().max(120).optional(),
  utmCampaign: z.string().trim().max(160).optional(),
  utmTerm: z.string().trim().max(160).optional(),
  utmContent: z.string().trim().max(160).optional(),
});

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return NextResponse.json({ error: "Please review the highlighted fields.", fieldErrors }, { status: 400 });
  }

  const data = parsed.data;
  const formSettings = await getSettings("form");

  // Honeypot spam trap — silently succeed without persisting
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, message: formSettings.successMessage });
  }

  // Rate limit per IP (max 6 inquiries per 15 minutes)
  const ipHash = await clientIpHash();
  const limit = await rateLimit({ bucket: "inquiry-ip", key: ipHash, limit: 6, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions from your network. Please wait a few minutes or contact us via WhatsApp." },
      { status: 429 },
    );
  }

  // Idempotency / duplicate submission protection
  const existing = await db.formSubmission.findUnique({ where: { idempotencyKey: data.idempotencyKey }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ ok: true, submissionId: existing.id, message: formSettings.successMessage });
  }

  // Validate service exists and is published
  const service = await db.service.findFirst({
    where: { id: data.serviceId, status: "PUBLISHED", deletedAt: null },
    select: { id: true, name: true },
  });
  if (!service) {
    return NextResponse.json(
      { error: "The selected service is no longer available. Please choose another.", fieldErrors: { serviceId: "Please select an available service." } },
      { status: 400 },
    );
  }

  // Validate budget against configured options
  if (!formSettings.budgetOptions.includes(data.budget)) {
    return NextResponse.json(
      { error: "Please select one of the listed budget ranges.", fieldErrors: { budget: "Invalid budget option." } },
      { status: 400 },
    );
  }

  // Ensure primary form definition exists
  let formDef = await db.formDefinition.findUnique({ where: { key: "project-inquiry" } });
  if (!formDef) {
    formDef = await db.formDefinition.create({
      data: {
        key: "project-inquiry",
        name: "Project Inquiry",
        successMessage: formSettings.successMessage,
      },
    });
  }

  const ua = await userAgent();

  // Persist submission + lead + initial activity atomically
  const result = await db.$transaction(async (tx) => {
    const submission = await tx.formSubmission.create({
      data: {
        formId: formDef.id,
        idempotencyKey: data.idempotencyKey,
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        serviceId: service.id,
        serviceName: service.name,
        budget: data.budget,
        message: data.message || null,
        sourcePage: data.sourcePage?.slice(0, 512) ?? null,
        referrer: data.referrer?.slice(0, 512) ?? null,
        utmSource: data.utmSource ?? null,
        utmMedium: data.utmMedium ?? null,
        utmCampaign: data.utmCampaign ?? null,
        utmTerm: data.utmTerm ?? null,
        utmContent: data.utmContent ?? null,
        ipHash,
        userAgent: ua,
      },
    });

    let leadId: string | null = null;
    if (formDef.createLead) {
      const lead = await tx.lead.create({
        data: {
          submissionId: submission.id,
          fullName: submission.fullName,
          email: submission.email,
          phone: submission.phone,
          serviceId: service.id,
          budget: submission.budget,
          status: "NEW",
          source: data.utmSource || data.sourcePage || "Website Inquiry",
          activities: {
            create: {
              type: "CREATED",
              toStatus: "NEW",
              message: `Inquiry submitted for ${service.name} (${data.budget})`,
              actorName: "Website Form",
            },
          },
        },
      });
      leadId = lead.id;
    }

    return { submission, leadId };
  });

  // Email delivery — wrapped so email failures NEVER lose or fail the saved inquiry
  const firstName = data.fullName.split(/\s+/)[0] || data.fullName;
  const submittedAt = formatDateTime(result.submission.createdAt);
  const cfg = await emailConfig();

  const emailTasks: Array<Promise<unknown>> = [];
  if (formDef.sendConfirmation) {
    emailTasks.push(
      queueEmail({
        template: "CUSTOMER_CONFIRMATION",
        to: result.submission.email,
        submissionId: result.submission.id,
        vars: {
          firstName,
          name: result.submission.fullName,
          email: result.submission.email,
          phone: result.submission.phone ?? "",
          service: service.name,
          budget: data.budget,
          message: data.message || "—",
          submittedAt,
        },
      }).catch((e) => console.error("[inquiry] customer email failed", e)),
    );
  }
  if (formDef.notifyAdmin && cfg.adminRecipient) {
    emailTasks.push(
      queueEmail({
        template: "ADMIN_NOTIFICATION",
        to: cfg.adminRecipient,
        replyTo: result.submission.email,
        submissionId: result.submission.id,
        vars: {
          firstName,
          name: result.submission.fullName,
          email: result.submission.email,
          phone: result.submission.phone ?? "",
          service: service.name,
          budget: data.budget,
          message: data.message || "(No project description provided)",
          submittedAt,
          adminLink: adminUrl(`/forms?id=${result.submission.id}`),
        },
      }).catch((e) => console.error("[inquiry] admin email failed", e)),
    );
  }

  await Promise.allSettled(emailTasks);

  return NextResponse.json({
    ok: true,
    submissionId: result.submission.id,
    leadId: result.leadId,
    message: formDef.successMessage || formSettings.successMessage,
  });
}
