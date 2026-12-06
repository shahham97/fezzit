"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function deleteLoginAttemptAction(id: string) {
  await requireAdmin();
  await db.adminLoginAttempt.delete({ where: { id } });
  revalidatePath("/console/security-logs");
}

export async function clearFailedAttemptsAction() {
  await requireAdmin();
  await db.adminLoginAttempt.deleteMany({ where: { success: false } });
  revalidatePath("/console/security-logs");
}
