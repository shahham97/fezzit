import { NextResponse } from "next/server";
import { Resend } from "resend";
import { emailConfig } from "@/lib/email";
import { env } from "@/lib/env";

function extractBareEmail(address: string): string {
  const match = address.match(/<([^>]+)>/);
  return (match ? match[1] : address).trim().toLowerCase();
}

export async function POST(req: Request) {
  const e = env();
  if (!e.RESEND_API_KEY || !e.RESEND_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Inbound webhook not configured." }, { status: 503 });
  }

  const payload = await req.text();
  const id = req.headers.get("svix-id");
  const timestamp = req.headers.get("svix-timestamp");
  const signature = req.headers.get("svix-signature");

  if (!id || !timestamp || !signature) {
    return NextResponse.json({ error: "Missing webhook signature headers." }, { status: 400 });
  }

  const resend = new Resend(e.RESEND_API_KEY);
  let event: ReturnType<typeof resend.webhooks.verify>;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: { id, timestamp, signature },
      webhookSecret: e.RESEND_WEBHOOK_SECRET,
    });
  } catch (err) {
    console.warn("[resend-inbound] signature verification failed", err);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  if (event.type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const cfg = await emailConfig();
  const forwardTo = (e.INBOUND_FORWARD_TO || cfg.adminRecipient || "").trim();
  if (!forwardTo) {
    return NextResponse.json({ ok: true, skipped: "No forward recipient configured." });
  }

  const fromAddress = cfg.from || "Hammad Saif Corp. <info@hammadsaif.tech>";
  const bareForwardTo = extractBareEmail(forwardTo);
  const bareFromAddress = extractBareEmail(fromAddress);
  const bareSender = extractBareEmail(event.data.from);

  const alreadyToTarget = event.data.to.some((t) => extractBareEmail(t) === bareForwardTo);
  const selfFwdLoop = bareSender === bareFromAddress && event.data.subject?.startsWith("Fwd:");
  if (alreadyToTarget || selfFwdLoop) {
    return NextResponse.json({ ok: true, skipped: "Loop prevented." });
  }

  const { data, error } = await resend.emails.receiving.forward({
    emailId: event.data.email_id,
    from: fromAddress,
    to: forwardTo,
    passthrough: true,
  });

  if (error) {
    console.error("[resend-inbound] forward failed", error);
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true, forwardedId: data?.id ?? null });
}
