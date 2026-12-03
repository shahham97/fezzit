"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/app/console/login/actions";

export default function AdminAccountPage() {
  const [state, action, pending] = useActionState(changePasswordAction, {});

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold">Security</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Account Password</h1>
        <p className="text-xs text-steel mt-1">
          Changing your password automatically invalidates all other active admin sessions.
        </p>
      </div>

      <form action={action} className="rounded-2xl glass-panel p-6 space-y-4">
        <div>
          <label className="block text-xs text-steel mb-1">Current Password</label>
          <input
            type="password"
            name="currentPassword"
            required
            className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
          />
        </div>
        <div>
          <label className="block text-xs text-steel mb-1">New Password (12+ chars, upper, lower, number)</label>
          <input
            type="password"
            name="newPassword"
            required
            className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
          />
        </div>
        <div>
          <label className="block text-xs text-steel mb-1">Confirm New Password</label>
          <input
            type="password"
            name="confirmPassword"
            required
            className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
          />
        </div>

        {state.error && (
          <p className="rounded-lg border border-red-400/35 bg-red-950/35 px-3 py-2 text-xs text-red-200">{state.error}</p>
        )}
        {state.ok && (
          <p className="rounded-lg border border-emerald-400/35 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200">
            Password updated successfully.
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian cursor-pointer"
        >
          {pending ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
