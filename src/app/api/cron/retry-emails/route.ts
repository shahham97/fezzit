import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { retryDueEmails } from "@/lib/email";
import { safeEqual } from "@/lib/security";

export async function GET(req: Request) {
  const secret = env().CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET not configured." }, { status: 503 });
  }
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || !safeEqual(token, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const retried = await retryDueEmails(25);
  return NextResponse.json({ ok: true, retried });
}
