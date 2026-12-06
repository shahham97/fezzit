import { NextResponse } from "next/server";
import { verifyAttemptToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { MAX_MEDIA_BYTES, storeMedia } from "@/lib/media";
import { isSameOriginRequest } from "@/lib/security";

/**
 * Attaches a single front-camera snapshot to a genuinely failed AdminLoginAttempt.
 * Protected by a 60-second HMAC-signed attemptToken issued exclusively by the server
 * on failed login, single-use (rejected if snapshotMediaId is already set).
 */
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const token = String(form.get("attemptToken") ?? "");
  const attemptId = verifyAttemptToken(token);
  if (!attemptId) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 403 });
  }

  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: "Invalid image" }, { status: 400 });
  }

  const attempt = await db.adminLoginAttempt.findUnique({
    where: { id: attemptId },
    select: { id: true, success: true, snapshotMediaId: true },
  });
  if (!attempt || attempt.success || attempt.snapshotMediaId) {
    return NextResponse.json({ error: "Snapshot already recorded" }, { status: 409 });
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const stored = await storeMedia(buf, `login-attempt-${attemptId}.jpg`, "Failed login attempt snapshot");
    await db.adminLoginAttempt.update({
      where: { id: attemptId },
      data: { snapshotMediaId: stored.id },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not store snapshot" }, { status: 400 });
  }
}
