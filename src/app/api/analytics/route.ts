import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import type { DeviceType } from "@prisma/client";
import { db } from "@/lib/db";
import { clientIpHash, isSameOriginRequest, rateLimit } from "@/lib/security";
import { getSettings } from "@/lib/settings";

const eventSchema = z.object({
  sessionId: z.string().min(8).max(64),
  visitorId: z.string().min(8).max(64),
  type: z.enum(["pageview", "event"]).default("pageview"),
  name: z.string().max(120).optional(),
  path: z.string().min(1).max(512),
  referrer: z.string().max(512).optional(),
  utmSource: z.string().max(120).optional(),
  utmMedium: z.string().max(120).optional(),
  utmCampaign: z.string().max(160).optional(),
});

function detectDevice(ua: string): DeviceType {
  if (/bot|crawler|spider|headless|lighthouse|preview/i.test(ua)) return "BOT";
  if (/ipad|tablet|playbook|silk/i.test(ua)) return "TABLET";
  if (/mobi|iphone|android/i.test(ua)) return "MOBILE";
  if (ua.length > 0) return "DESKTOP";
  return "UNKNOWN";
}

function referrerHost(ref?: string): string | null {
  if (!ref) return null;
  try {
    return new URL(ref).hostname.replace(/^www\./, "").slice(0, 255);
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const settings = await getSettings("analytics");
  if (!settings.enabled) return NextResponse.json({ ok: true, ignored: true });

  const ipHash = await clientIpHash();
  const limit = await rateLimit({ bucket: "analytics-ip", key: ipHash, limit: 120, windowMs: 5 * 60 * 1000 });
  if (!limit.allowed) return NextResponse.json({ ok: true, throttled: true }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const h = await headers();
  const ua = h.get("user-agent") ?? "";
  const device = detectDevice(ua);
  if (device === "BOT") return NextResponse.json({ ok: true, ignored: true });

  const rawCountry = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? null;
  const country = rawCountry && /^[A-Z]{2}$/i.test(rawCountry) ? rawCountry.toUpperCase() : null;
  const d = parsed.data;

  try {
    await db.analyticsSession.upsert({
      where: { id: d.sessionId },
      create: {
        id: d.sessionId,
        visitorId: d.visitorId,
        landingPage: d.path,
        referrer: d.referrer ?? null,
        referrerHost: referrerHost(d.referrer),
        device,
        country,
        utmSource: d.utmSource ?? null,
        utmMedium: d.utmMedium ?? null,
        utmCampaign: d.utmCampaign ?? null,
        pageViews: d.type === "pageview" ? 1 : 0,
      },
      update: {
        lastSeenAt: new Date(),
        ...(d.type === "pageview" ? { pageViews: { increment: 1 } } : {}),
      },
    });

    await db.analyticsEvent.create({
      data: {
        sessionId: d.sessionId,
        type: d.type,
        name: d.name ?? null,
        path: d.path,
      },
    });
  } catch (err) {
    console.error("[analytics] record failed", err);
  }

  return NextResponse.json({ ok: true });
}
