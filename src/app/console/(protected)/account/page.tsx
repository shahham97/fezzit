"use client";

import { useActionState } from "react";
import { changePasswordAction, setPinAction } from "@/app/console/login/actions";

export default function AdminAccountPage() {
  const [pwState, pwAction, pwPending] = useActionState(changePasswordAction, {});
  const [pinState, pinAction, pinPending] = useActionState(setPinAction, {});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl">
      {/* Password Update */}
      <div className="space-y-5">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Security</p>
          <h1 className="font-display text-2xl font-semibold text-silver">Account Password</h1>
          <p className="text-xs text-steel mt-1">
            Changing your password automatically invalidates all other active admin sessions.
          </p>
        </div>

        <form action={pwAction} className="rounded-2xl glass-panel p-6 space-y-4">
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

          {pwState.error && (
            <p className="rounded-lg border border-red-400/35 bg-red-950/35 px-3 py-2 text-xs text-red-200">
              {pwState.error}
            </p>
          )}
          {pwState.ok && (
            <p className="rounded-lg border border-emerald-400/35 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200">
              Password updated successfully.
            </p>
          )}

          <button
            type="submit"
            disabled={pwPending}
            className="rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian cursor-pointer"
          >
            {pwPending ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* Quick PIN Setup */}
      <div className="space-y-5">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Quick Access</p>
          <h2 className="font-display text-2xl font-semibold text-silver">Admin Login PIN</h2>
          <p className="text-xs text-steel mt-1">
            Set or change your 4–8 digit PIN for quick sign-in. Shares the same 3-attempt collective 30-minute lockout.
          </p>
        </div>

        <form action={pinAction} className="rounded-2xl glass-panel p-6 space-y-4">
          <div>
            <label className="block text-xs text-steel mb-1">Current Password (verification)</label>
            <input
              type="password"
              name="currentPassword"
              required
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver"
            />
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">New PIN (4 to 8 digits)</label>
            <input
              type="password"
              name="newPin"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              maxLength={8}
              required
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm font-mono tracking-widest text-silver"
            />
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Confirm New PIN</label>
            <input
              type="password"
              name="confirmPin"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              maxLength={8}
              required
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm font-mono tracking-widest text-silver"
            />
          </div>

          {pinState.error && (
            <p className="rounded-lg border border-red-400/35 bg-red-950/35 px-3 py-2 text-xs text-red-200">
              {pinState.error}
            </p>
          )}
          {pinState.ok && (
            <p className="rounded-lg border border-emerald-400/35 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200">
              Admin PIN saved successfully.
            </p>
          )}

          <button
            type="submit"
            disabled={pinPending}
            className="rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian cursor-pointer"
          >
            {pinPending ? "Saving PIN..." : "Save Admin PIN"}
          </button>
        </form>
      </div>
    </div>
  );
}
