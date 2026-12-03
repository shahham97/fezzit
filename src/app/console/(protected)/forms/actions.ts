"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveSettings } from "@/lib/settings";

export async function updateSubmissionStatusAction(id: string, status: "NEW" | "REVIEWED" | "SPAM" | "ARCHIVED") {
  await requireAdmin();
  await db.formSubmission.update({ where: { id }, data: { status } });
  revalidatePath("/console/forms");
}

export async function saveFormBudgetSettingsAction(currency: string, optionsText: string, successMessage: string) {
  await requireAdmin();
  const budgetOptions = optionsText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (budgetOptions.length === 0) return { ok: false, error: "Provide at least one budget option." };
  await saveSettings("form", {
    currency: currency.trim().toUpperCase().slice(0, 3) || "USD",
    budgetOptions,
    successMessage: successMessage.trim() || "Thank you — your inquiry has been received.",
  });
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/console/forms");
  return { ok: true };
}
