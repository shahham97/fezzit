import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseStoredDescriptors } from "@/lib/face";
import AccountClient from "./AccountClient";

export const dynamic = "force-dynamic";

export default async function AdminAccountPage() {
  const admin = await requireAdmin();
  const user = await db.adminUser.findUnique({
    where: { id: admin.id },
    select: {
      faceAuthEnabled: true,
      faceDescriptors: true,
      faceReferenceMediaId: true,
    },
  });

  const enrolledCount = parseStoredDescriptors(user?.faceDescriptors).length;

  return (
    <AccountClient
      faceAuthEnabled={Boolean(user?.faceAuthEnabled && enrolledCount > 0)}
      enrolledCount={enrolledCount}
      referencePhotoUrl={user?.faceReferenceMediaId ? `/media/${user.faceReferenceMediaId}` : null}
    />
  );
}
