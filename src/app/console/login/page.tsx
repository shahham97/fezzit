"use client";

import { useActionState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction } from "./actions";

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [state, action, pending] = useActionState(loginAction, {});

  useEffect(() => {
    if (state.redirectTo) {
      window.location.assign(state.redirectTo);
    }
  }, [state.redirectTo]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="admin-email" className="block text-xs font-medium text-silver/90 mb-1.5">
          Email Address
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-sm text-silver focus:outline-none focus:border-gold"
          placeholder="admin@hammadsaif.tech"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="block text-xs font-medium text-silver/90 mb-1.5">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-sm text-silver focus:outline-none focus:border-gold"
          placeholder="••••••••••••"
        />
      </div>

      {state.error && (
        <div role="alert" className="rounded-lg border border-red-400/35 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-gold py-2.5 text-sm font-semibold text-obsidian hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
      >
        {pending ? "Signing in..." : "Sign in to Admin Portal"}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 bg-obsidian text-silver">
      <div className="w-full max-w-md rounded-2xl glass-panel p-8 space-y-6">
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hs-logo-dark.svg" alt="hammadsaif.tech" className="h-11 w-auto" />
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Administration</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-silver">Sign in</h1>
          </div>
        </div>
        <Suspense fallback={<div className="h-44 animate-pulse rounded-lg bg-white/5" />}>
          <LoginForm />
        </Suspense>
        <p className="text-[11px] text-steel text-center">
          Authorized personnel only. Sessions expire automatically after 12 hours.
        </p>
      </div>
    </main>
  );
}
