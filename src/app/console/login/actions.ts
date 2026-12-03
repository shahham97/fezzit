"use server";

import { redirect } from "next/navigation";
import { changePassword, login, logout, requireAdmin } from "@/lib/auth";

export async function loginAction(
  _prev: { error?: string; redirectTo?: string },
  formData: FormData,
): Promise<{ error?: string; redirectTo?: string }> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");
  if (!email || !password) return { error: "Please enter both email and password." };

  const res = await login(email, password);
  if (!res.ok) return { error: res.error };

  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/console") ? next : "/";
  return { redirectTo: safeNext };
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function changePasswordAction(
  _prev: { error?: string; ok?: boolean },
  formData: FormData,
): Promise<{ error?: string; ok?: boolean }> {
  const admin = await requireAdmin();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (next !== confirm) return { error: "New passwords do not match." };
  const res = await changePassword(admin.id, current, next);
  if (!res.ok) return { error: res.error };
  return { ok: true };
}
