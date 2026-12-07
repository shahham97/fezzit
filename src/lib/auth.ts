import "server-only";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { AdminUser } from "@prisma/client";
import { db } from "@/lib/db";
import { isProd } from "@/lib/env";
import { matchFaceDescriptor, parseFaceDescriptor, parseStoredDescriptors } from "@/lib/face";
import { MAX_MEDIA_BYTES, storeMedia } from "@/lib/media";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { clientIpHash, hmac, randomToken, safeEqual, userAgent } from "@/lib/security";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_MS = 30 * 60 * 1000; // 30 minutes
const BCRYPT_ROUNDS = 10;
const DUMMY_HASH = "$2b$10$TnvGVHWjKmAHB8MQVYnHjOJnBgGXTF0mv6N.zhwIdCF5GFZYs2QaW"; // equalises timing for unknown emails/PINs
const STRICT_EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export type SafeAdmin = Pick<AdminUser, "id" | "email" | "name" | "role">;

export type AuthResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      remainingAttempts?: number;
      lockedMinutes?: number;
      attemptToken?: string;
    };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function validatePasswordStrength(pw: string): string | null {
  if (pw.length < 12) return "Password must be at least 12 characters.";
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) {
    return "Use upper- and lower-case letters and at least one number.";
  }
  return null;
}

export function validatePinFormat(pin: string): string | null {
  if (!/^\d{4,8}$/.test(pin)) return "PIN must be 4 to 8 digits (numbers only).";
  return null;
}

/** Short-lived (60s) HMAC-signed token allowing a single snapshot upload for a specific failed login attempt. */
export function signAttemptToken(attemptId: string): string {
  const exp = Date.now() + 60_000;
  const payload = `${attemptId}.${exp}`;
  const sig = hmac(`snap:${payload}`);
  return `${payload}.${sig}`;
}

export function verifyAttemptToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [attemptId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!attemptId || !Number.isFinite(exp) || Date.now() > exp) return null;
  const expected = hmac(`snap:${attemptId}.${expStr}`);
  return safeEqual(sig, expected) ? attemptId : null;
}

/**
 * Collective lockout check across BOTH Password and PIN attempts for the current IP.
 * Any successful login resets the failure streak.
 */
export async function getLockoutState(ipHash: string): Promise<{
  locked: boolean;
  minutesLeft: number;
  failedCount: number;
}> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - LOCKOUT_MS);

  const recent = await db.adminLoginAttempt.findMany({
    where: { ipHash, createdAt: { gte: windowStart } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { success: true, lockedUntil: true, createdAt: true },
  });

  // Stop counting at the most recent successful login
  let failedCount = 0;
  let activeLockUntil: Date | null = null;
  for (const row of recent) {
    if (row.success) break;
    failedCount += 1;
    if (row.lockedUntil && row.lockedUntil > now) {
      if (!activeLockUntil || row.lockedUntil > activeLockUntil) {
        activeLockUntil = row.lockedUntil;
      }
    }
  }

  if (activeLockUntil && activeLockUntil > now) {
    const minutesLeft = Math.max(1, Math.ceil((activeLockUntil.getTime() - now.getTime()) / 60_000));
    return { locked: true, minutesLeft, failedCount };
  }

  if (failedCount >= MAX_FAILED_ATTEMPTS) {
    return { locked: true, minutesLeft: 30, failedCount };
  }

  return { locked: false, minutesLeft: 0, failedCount };
}

async function saveOptionalSnapshot(snapshotFile: File | null | undefined, label: string): Promise<string | null> {
  if (!snapshotFile || snapshotFile.size === 0 || snapshotFile.size > MAX_MEDIA_BYTES) return null;
  try {
    const buf = Buffer.from(await snapshotFile.arrayBuffer());
    const stored = await storeMedia(buf, `${label}.jpg`, "Failed login attempt snapshot");
    return stored.id;
  } catch {
    return null;
  }
}

async function recordFailure(
  ipHash: string,
  method: "PASSWORD" | "PIN",
  emailAttempted: string | null,
  priorFailures: number,
  snapshotFile?: File | null,
  customMessage?: string,
): Promise<AuthResult> {
  const attemptNumber = priorFailures + 1;
  const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - attemptNumber);
  const lockedUntil = remaining === 0 ? new Date(Date.now() + LOCKOUT_MS) : null;

  const [ua, snapshotMediaId] = await Promise.all([
    userAgent(),
    saveOptionalSnapshot(snapshotFile, `login-attempt-${Date.now()}`),
  ]);

  const row = await db.adminLoginAttempt.create({
    data: {
      method,
      emailAttempted,
      ipHash,
      userAgent: ua,
      success: false,
      attemptNumber,
      lockedUntil,
      snapshotMediaId,
    },
    select: { id: true },
  });

  const attemptToken = snapshotMediaId ? undefined : signAttemptToken(row.id);

  if (remaining === 0) {
    return {
      ok: false,
      error: "3 failed login attempts reached. The admin portal is locked for 30 minutes.",
      remainingAttempts: 0,
      lockedMinutes: 30,
      attemptToken,
    };
  }

  const label = remaining === 1 ? "1 attempt remaining" : `${remaining} attempts remaining`;
  const reason = customMessage ?? `Invalid ${method === "PIN" ? "PIN" : "email or password"}`;
  return {
    ok: false,
    error: `${reason}. ${label} before a 30-minute lockout.`,
    remainingAttempts: remaining,
    attemptToken,
  };
}

export type LoginFaceOptions = {
  faceDescriptor?: string | null;
  snapshotFile?: File | null;
};

function verifyUserFace(
  user: { faceAuthEnabled: boolean; faceDescriptors: unknown },
  faceDescriptorRaw?: string | null,
): { ok: true } | { ok: false; reason: string } {
  if (process.env.DISABLE_FACE_CHECK === "true" || !user.faceAuthEnabled) {
    return { ok: true };
  }
  const enrolled = parseStoredDescriptors(user.faceDescriptors);
  if (enrolled.length === 0) return { ok: true };

  const live = parseFaceDescriptor(faceDescriptorRaw);
  if (!live) {
    return { ok: false, reason: "Live face photo is required to sign in" };
  }
  const { matched } = matchFaceDescriptor(live, enrolled);
  if (!matched) {
    return { ok: false, reason: "Face verification failed — photo does not match authorized admin" };
  }
  return { ok: true };
}

export async function isFaceAuthRequired(): Promise<boolean> {
  if (process.env.DISABLE_FACE_CHECK === "true") return false;
  const count = await db.adminUser.count({
    where: { isActive: true, faceAuthEnabled: true },
  });
  return count > 0;
}

export async function login(
  emailRaw: string,
  password: string,
  opts?: LoginFaceOptions,
): Promise<AuthResult> {
  const email = emailRaw.trim().toLowerCase();
  const [ipHash, ua] = await Promise.all([clientIpHash(), userAgent()]);

  // Strict input & anti-SQLi validation before querying AdminUser
  const badInput =
    email.length > 191 ||
    password.length === 0 ||
    password.length > 200 ||
    email.includes("\0") ||
    password.includes("\0") ||
    !STRICT_EMAIL_RE.test(email);

  if (badInput) {
    const state = await getLockoutState(ipHash);
    if (state.locked) {
      return {
        ok: false,
        error: `Admin portal is locked due to 3 failed attempts. Try again in ${state.minutesLeft} minute${state.minutesLeft === 1 ? "" : "s"}.`,
        remainingAttempts: 0,
        lockedMinutes: state.minutesLeft,
      };
    }
    return recordFailure(ipHash, "PASSWORD", email.slice(0, 191) || null, state.failedCount, opts?.snapshotFile);
  }

  // Parallel read: lockout state + user lookup in a single roundtrip
  const [state, user] = await Promise.all([
    getLockoutState(ipHash),
    db.adminUser.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        isActive: true,
        faceAuthEnabled: true,
        faceDescriptors: true,
      },
    }),
  ]);

  if (state.locked) {
    return {
      ok: false,
      error: `Admin portal is locked due to 3 failed attempts. Try again in ${state.minutesLeft} minute${state.minutesLeft === 1 ? "" : "s"}.`,
      remainingAttempts: 0,
      lockedMinutes: state.minutesLeft,
    };
  }

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !valid || !user.isActive) {
    return recordFailure(ipHash, "PASSWORD", email || null, state.failedCount, opts?.snapshotFile);
  }

  const faceCheck = verifyUserFace(user, opts?.faceDescriptor);
  if (!faceCheck.ok) {
    return recordFailure(ipHash, "PASSWORD", user.email, state.failedCount, opts?.snapshotFile, faceCheck.reason);
  }

  // Parallel write: create session + audit log + lastLoginAt in 1 roundtrip
  await completeLogin(user.id, user.email, "PASSWORD", ipHash, ua);
  return { ok: true };
}

export async function loginWithPin(pinRaw: string, opts?: LoginFaceOptions): Promise<AuthResult> {
  const pin = pinRaw.trim();
  const [ipHash, ua] = await Promise.all([clientIpHash(), userAgent()]);

  // Strict numeric-only PIN check (blocks SQLi / non-digit payloads before user lookup)
  if (!/^\d{4,8}$/.test(pin)) {
    const state = await getLockoutState(ipHash);
    if (state.locked) {
      return {
        ok: false,
        error: `Admin portal is locked due to 3 failed attempts. Try again in ${state.minutesLeft} minute${state.minutesLeft === 1 ? "" : "s"}.`,
        remainingAttempts: 0,
        lockedMinutes: state.minutesLeft,
      };
    }
    return recordFailure(ipHash, "PIN", null, state.failedCount, opts?.snapshotFile);
  }

  // Parallel read: lockout state + active PIN-enabled admins in 1 roundtrip
  const [state, admins] = await Promise.all([
    getLockoutState(ipHash),
    db.adminUser.findMany({
      where: { isActive: true, pinHash: { not: null } },
      select: { id: true, email: true, pinHash: true, faceAuthEnabled: true, faceDescriptors: true },
    }),
  ]);

  if (state.locked) {
    return {
      ok: false,
      error: `Admin portal is locked due to 3 failed attempts. Try again in ${state.minutesLeft} minute${state.minutesLeft === 1 ? "" : "s"}.`,
      remainingAttempts: 0,
      lockedMinutes: state.minutesLeft,
    };
  }

  let matched: { id: string; email: string; faceAuthEnabled: boolean; faceDescriptors: unknown } | null = null;
  if (admins.length === 0) {
    await bcrypt.compare(pin, DUMMY_HASH);
  } else {
    const results = await Promise.all(
      admins.map(async (a) => (a.pinHash && (await bcrypt.compare(pin, a.pinHash)) ? a : null)),
    );
    const found = results.find(Boolean);
    if (found) matched = found;
  }

  if (!matched) {
    return recordFailure(ipHash, "PIN", null, state.failedCount, opts?.snapshotFile);
  }

  const faceCheck = verifyUserFace(matched, opts?.faceDescriptor);
  if (!faceCheck.ok) {
    return recordFailure(ipHash, "PIN", matched.email, state.failedCount, opts?.snapshotFile, faceCheck.reason);
  }

  // Parallel write: create session + audit log + lastLoginAt in 1 roundtrip
  await completeLogin(matched.id, matched.email, "PIN", ipHash, ua);
  return { ok: true };
}

function runAfterResponse(task: () => Promise<unknown>): void {
  try {
    after(async () => {
      await task().catch(() => undefined);
    });
  } catch {
    void task().catch(() => undefined);
  }
}

async function completeLogin(
  userId: string,
  email: string,
  method: "PASSWORD" | "PIN",
  ipHash: string,
  ua: string | null,
): Promise<void> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await Promise.all([
    db.adminSession.create({
      data: {
        tokenHash: hmac(`session:${token}`),
        userId,
        expiresAt,
        ipHash,
        userAgent: ua,
      },
    }),
    db.adminLoginAttempt.create({
      data: {
        method,
        emailAttempted: email,
        ipHash,
        userAgent: ua,
        success: true,
        attemptNumber: 0,
      },
    }),
  ]);

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });

  runAfterResponse(() =>
    Promise.all([
      db.adminUser.update({
        where: { id: userId },
        data: { lastLoginAt: new Date() },
      }),
      db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    ]),
  );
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

export async function changePassword(userId: string, current: string, next: string): Promise<AuthResult> {
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    return { ok: false, error: "Current password is incorrect." };
  }
  const weak = validatePasswordStrength(next);
  if (weak) return { ok: false, error: weak };
  await db.adminUser.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value ?? "";
  await db.adminSession.deleteMany({ where: { userId, NOT: { tokenHash: hmac(`session:${token}`) } } });
  return { ok: true };
}

export async function setAdminPin(userId: string, currentPassword: string, newPin: string): Promise<AuthResult> {
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return { ok: false, error: "Current password is incorrect." };
  }
  const invalid = validatePinFormat(newPin.trim());
  if (invalid) return { ok: false, error: invalid };
  await db.adminUser.update({
    where: { id: userId },
    data: { pinHash: await bcrypt.hash(newPin.trim(), BCRYPT_ROUNDS) },
  });
  return { ok: true };
}

export async function enrollAdminFace(
  userId: string,
  descriptorsRaw: string,
  referencePhoto: File | null,
): Promise<AuthResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(descriptorsRaw);
  } catch {
    return { ok: false, error: "Invalid face descriptor payload." };
  }
  const descriptors = parseStoredDescriptors(parsed);
  if (descriptors.length === 0) {
    return { ok: false, error: "No valid face detected. Please look clearly at the camera and try again." };
  }

  let refMediaId: string | undefined;
  if (referencePhoto && referencePhoto.size > 0 && referencePhoto.size <= MAX_MEDIA_BYTES) {
    const buf = Buffer.from(await referencePhoto.arrayBuffer());
    const stored = await storeMedia(buf, `admin-face-ref-${Date.now()}.jpg`, "Authorized admin reference photo");
    refMediaId = stored.id;
  }

  await db.adminUser.update({
    where: { id: userId },
    data: {
      faceDescriptors: descriptors,
      faceAuthEnabled: true,
      ...(refMediaId ? { faceReferenceMediaId: refMediaId } : {}),
    },
  });
  return { ok: true };
}

export async function disableAdminFace(userId: string, currentPassword: string): Promise<AuthResult> {
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return { ok: false, error: "Current password is incorrect." };
  }
  await db.adminUser.update({
    where: { id: userId },
    data: { faceAuthEnabled: false },
  });
  return { ok: true };
}
