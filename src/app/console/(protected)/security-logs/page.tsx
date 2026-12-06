import { db } from "@/lib/db";
import { mediaPath } from "@/lib/media";
import SecurityLogsClient from "./SecurityLogsClient";

export const dynamic = "force-dynamic";

export default async function AdminSecurityLogsPage() {
  const rows = await db.adminLoginAttempt.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const serialized = rows.map((r) => ({
    id: r.id,
    method: r.method,
    emailAttempted: r.emailAttempted,
    ipHash: r.ipHash,
    userAgent: r.userAgent,
    success: r.success,
    attemptNumber: r.attemptNumber,
    lockedUntil: r.lockedUntil ? r.lockedUntil.toISOString() : null,
    snapshotUrl: r.snapshotMediaId ? mediaPath(r.snapshotMediaId) : null,
    createdAt: r.createdAt.toISOString(),
  }));

  return <SecurityLogsClient attempts={serialized} />;
}
