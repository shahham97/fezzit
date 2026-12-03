import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

/** Keyed hash — used for IPs and session tokens so raw values are never stored. */
export function hmac(input: string): string {
  return createHmac("sha256", env().AUTH_SECRET).update(input).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? h.get("x-real-ip") ?? "0.0.0.0").trim();
}

export async function clientIpHash(): Promise<string> {
  return hmac(`ip:${await clientIp()}`);
}

export async function userAgent(): Promise<string | null> {
  const h = await headers();
  return h.get("user-agent")?.slice(0, 255) ?? null;
}

/**
 * Database-backed sliding window rate limiter (works across serverless instances).
 * Returns true when the action is allowed. Only failed/limited events are counted when `countOnlyFailures`.
 */
export async function rateLimit(opts: {
  bucket: string;
  key: string;
  limit: number;
  windowMs: number;
  record?: boolean;
  countOnlyFailures?: boolean;
}): Promise<{ allowed: boolean; remaining: number }> {
  const since = new Date(Date.now() - opts.windowMs);
  const count = await db.rateLimitEvent.count({
    where: {
      bucket: opts.bucket,
      key: opts.key,
      createdAt: { gte: since },
      ...(opts.countOnlyFailures ? { success: false } : {}),
    },
  });
  const allowed = count < opts.limit;
  if (opts.record !== false && allowed) {
    await db.rateLimitEvent.create({ data: { bucket: opts.bucket, key: opts.key } });
  }
  // Opportunistic cleanup of old events (~2% of calls)
  if (Math.random() < 0.02) {
    void db.rateLimitEvent
      .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 864e5) } } })
      .catch(() => undefined);
  }
  return { allowed, remaining: Math.max(0, opts.limit - count - 1) };
}

export async function recordRateEvent(bucket: string, key: string, success: boolean): Promise<void> {
  await db.rateLimitEvent.create({ data: { bucket, key, success } });
}

/**
 * Same-origin CSRF check for mutating API routes.
 * Allows requests with no Origin header (non-browser / curl / same-origin sendBeacon in older UAs),
 * or where Origin's host matches the request Host header.
 */
export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = (req.headers.get("host") ?? "").toLowerCase();
  if (!host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}
