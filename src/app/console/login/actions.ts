"use server";

import { redirect } from "next/navigation";
import { changePassword, login, loginWithPin, logout, requireAdmin, setAdminPin } from "@/lib/auth";

export type LoginActionState = {
  error?: string;
  redirectTo?: string;
  remainingAttempts?: number;
  lockedMinutes?: number;
  attemptToken?: string;
};

export async function loginAction(_prev: LoginActionState, formData: FormData): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");
  if (!email || !password) return { error: "Please enter both email and password." };

  const res = await login(email, password);
  if (!res.ok) {
    return {
      error: res.error,
      remainingAttempts: res.remainingAttempts,
      lockedMinutes: res.lockedMinutes,
      attemptToken: res.attemptToken,
    };
  }

  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/console") ? next : "/";
  return { redirectTo: safeNext };
}

export async function loginWithPinAction(_prev: LoginActionState, formData: FormData): Promise<LoginActionState> {
  const pin = String(formData.get("pin") ?? "");
  const next = String(formData.get("next") ?? "/");
  if (!pin) return { error: "Please enter your PIN." };

  const res = await loginWithPin(pin);
  if (!res.ok) {
    return {
      error: res.error,
      remainingAttempts: res.remainingAttempts,
      lockedMinutes: res.lockedMinutes,
      attemptToken: res.attemptToken,
    };
  }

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

export async function setPinAction(
  _prev: { error?: string; ok?: boolean },
  formData: FormData,
): Promise<{ error?: string; ok?: boolean }> {
  const admin = await requireAdmin();
  const current = String(formData.get("currentPassword") ?? "");
  const pin = String(formData.get("newPin") ?? "");
  const confirm = String(formData.get("confirmPin") ?? "");
  if (pin !== confirm) return { error: "PIN entries do not match." };
  const res = await setAdminPin(admin.id, current, pin);
  if (!res.ok) return { error: res.error };
  return { ok: true };
}
