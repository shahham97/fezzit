import "server-only";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminUser } from "@prisma/client";
import { db } from "@/lib/db";
import { isProd } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { clientIpHash, hmac, randomToken, rateLimit, recordRateEvent, userAgent } from "@/lib/security";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const DUMMY_HASH = "$2b$12$TnvGVHWjKmAHB8MQVYnHjOJnBgGXTF0mv6N.zhwIdCF5GFZYs2QaW"; // equalises timing for unknown emails

export type SafeAdmin = Pick<AdminUser, "id" | "email" | "name" | "role">;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function validatePasswordStrength(pw: string): string | null {
  if (pw.length < 12) return "Password must be at least 12 characters.";
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) {
    return "Use upper- and lower-case letters and at least one number.";
  }
  return null;
}

type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const ipKey = await clientIpHash();
  const emailKey = hmac(`email:${email}`);
  const window = 15 * 60 * 1000;

  const [ipLimit, emailLimit] = await Promise.all([
    rateLimit({ bucket: "login-ip", key: ipKey, limit: 20, windowMs: window, record: false, countOnlyFailures: true }),
    rateLimit({ bucket: "login-email", key: emailKey, limit: 5, windowMs: window, record: false, countOnlyFailures: true }),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed) {
    return { ok: false, error: "Too many failed attempts. Please wait 15 minutes and try again." };
  }

  const user = await db.adminUser.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !valid || !user.isActive) {
    await Promise.all([
      recordRateEvent("login-ip", ipKey, false),
      recordRateEvent("login-email", emailKey, false),
    ]);
    return { ok: false, error: "Invalid email or password." };
  }

  await createSession(user.id);
  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { ok: true };
}

async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.adminSession.create({
    data: {
      tokenHash: hmac(`session:${token}`),
      userId,
      expiresAt,
      ipHash: await clientIpHash(),
      userAgent: await userAgent(),
    },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
    // No `domain` attribute: host-only cookie, never sent to the public website.
  });
  // Clean up expired sessions opportunistically
  void db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => undefined);
}

export const getAdmin = cache(async (): Promise<SafeAdmin | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({
    where: { tokenHash: hmac(`session:${token}`) },
    include: { user: { select: { id: true, email: true, name: true, role: true, isActive: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;
  if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
    void db.adminSession
      .update({ where: { id: session.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }
  const { id, email, name, role } = session.user;
  return { id, email, name, role };
});

/** Server-side authorization guard for every admin page and server action. */
export async function requireAdmin(): Promise<SafeAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect("/login");
  return admin;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.adminSession.deleteMany({ where: { tokenHash: hmac(`session:${token}`) } });
  }
  jar.delete(SESSION_COOKIE);
}

export async function changePassword(userId: string, current: string, next: string): Promise<LoginResult> {
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    return { ok: false, error: "Current password is incorrect." };
  }
  const weak = validatePasswordStrength(next);
  if (weak) return { ok: false, error: weak };
  await db.adminUser.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
  // Invalidate all other sessions
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value ?? "";
  await db.adminSession.deleteMany({ where: { userId, NOT: { tokenHash: hmac(`session:${token}`) } } });
  return { ok: true };
}
