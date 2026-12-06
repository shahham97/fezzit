"use client";

import { useActionState, useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction, loginWithPinAction, type LoginActionState } from "./actions";

const CAM_AUTH_KEY = "fz_cam_authorized";

/**
 * Captures a single front-camera frame on failed login when camera access
 * has been authorized on this browser/device (works on Chrome, Edge, Safari, and Firefox).
 */
async function captureSnapshotIfPermitted(attemptToken: string) {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
  try {
    let permitted = false;
    try {
      if (navigator.permissions?.query) {
        const perm = await navigator.permissions.query({ name: "camera" as PermissionName });
        if (perm.state === "denied") return;
        if (perm.state === "granted") permitted = true;
      }
    } catch {
      // Safari & Firefox throw on permissions.query({ name: "camera" }) — fall back to device flag
    }

    if (!permitted && typeof window !== "undefined") {
      permitted = window.localStorage.getItem(CAM_AUTH_KEY) === "1";
    }
    if (!permitted) return;

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    try {
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");

      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 1500);
        video.onloadeddata = () => {
          clearTimeout(timer);
          resolve();
        };
        void video.play().catch(() => {
          clearTimeout(timer);
          resolve();
        });
      });
      await new Promise((r) => setTimeout(r, 200));

      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (!blob) return;

      const fd = new FormData();
      fd.append("attemptToken", attemptToken);
      fd.append("image", blob, "attempt.jpg");
      await fetch("/api/admin/login-snapshot", { method: "POST", body: fd });
    } finally {
      stream.getTracks().forEach((t) => t.stop());
    }
  } catch {
    // Never interrupt login flow or reveal capture state
  }
}

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [mode, setMode] = useState<"password" | "pin">("password");
  const [pwState, pwAction, pwPending] = useActionState<LoginActionState, FormData>(loginAction, {});
  const [pinState, pinAction, pinPending] = useActionState<LoginActionState, FormData>(loginWithPinAction, {});
  const handledTokens = useRef<Set<string>>(new Set());

  const activeState = mode === "password" ? pwState : pinState;
  const pending = mode === "password" ? pwPending : pinPending;
  const locked = Boolean(pwState.lockedMinutes || pinState.lockedMinutes);

  useEffect(() => {
    const dest = pwState.redirectTo || pinState.redirectTo;
    if (dest) {
      window.location.assign(dest);
    }
  }, [pwState.redirectTo, pinState.redirectTo]);

  useEffect(() => {
    for (const token of [pwState.attemptToken, pinState.attemptToken]) {
      if (token && !handledTokens.current.has(token)) {
        handledTokens.current.add(token);
        void captureSnapshotIfPermitted(token);
      }
    }
  }, [pwState.attemptToken, pinState.attemptToken]);

  return (
    <div className="space-y-5">
      {/* Mode switcher: Password | PIN */}
      <div className="grid grid-cols-2 rounded-lg border border-white/10 bg-obsidian p-1 text-xs">
        <button
          type="button"
          onClick={() => setMode("password")}
          className={`rounded-md py-2 font-medium transition cursor-pointer ${
            mode === "password" ? "bg-gold text-obsidian" : "text-steel hover:text-silver"
          }`}
        >
          Email &amp; Password
        </button>
        <button
          type="button"
          onClick={() => setMode("pin")}
          className={`rounded-md py-2 font-medium transition cursor-pointer ${
            mode === "pin" ? "bg-gold text-obsidian" : "text-steel hover:text-silver"
          }`}
        >
          Quick PIN
        </button>
      </div>

      {mode === "password" ? (
        <form action={pwAction} autoComplete="off" className="space-y-4">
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
              disabled={locked}
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-sm text-silver focus:outline-none focus:border-gold disabled:opacity-50"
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
              disabled={locked}
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-sm text-silver focus:outline-none focus:border-gold disabled:opacity-50"
            />
          </div>

          {activeState.error && (
            <div
              role="alert"
              className={`rounded-lg border px-3.5 py-2.5 text-xs space-y-1 ${
                activeState.lockedMinutes
                  ? "border-red-500/50 bg-red-950/60 text-red-100"
                  : "border-amber-400/40 bg-amber-950/40 text-amber-200"
              }`}
            >
              <p className="font-medium">{activeState.error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={pending || locked}
            className="w-full rounded-lg bg-gold py-2.5 text-sm font-semibold text-obsidian hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {pending ? "Signing in..." : locked ? "Portal Locked" : "Sign in to Admin Portal"}
          </button>
        </form>
      ) : (
        <form action={pinAction} autoComplete="off" className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="admin-pin" className="block text-xs font-medium text-silver/90 mb-1.5">
              Admin PIN
            </label>
            <input
              id="admin-pin"
              name="pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              maxLength={8}
              required
              disabled={locked}
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-3 text-center text-lg tracking-[0.45em] font-mono text-silver focus:outline-none focus:border-gold disabled:opacity-50"
            />
          </div>

          {activeState.error && (
            <div
              role="alert"
              className={`rounded-lg border px-3.5 py-2.5 text-xs space-y-1 ${
                activeState.lockedMinutes
                  ? "border-red-500/50 bg-red-950/60 text-red-100"
                  : "border-amber-400/40 bg-amber-950/40 text-amber-200"
              }`}
            >
              <p className="font-medium">{activeState.error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={pending || locked}
            className="w-full rounded-lg bg-gold py-2.5 text-sm font-semibold text-obsidian hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {pending ? "Verifying PIN..." : locked ? "Portal Locked" : "Sign in with PIN"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 bg-obsidian text-silver">
      <div className="w-full max-w-md rounded-2xl glass-panel p-8 space-y-6">
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hs-logo-dark.svg" alt="Hammad Saif Corp." className="h-11 w-auto" />
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Administration</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-silver">Sign in</h1>
          </div>
        </div>
        <Suspense fallback={<div className="h-44 animate-pulse rounded-lg bg-white/5" />}>
          <LoginForm />
        </Suspense>
        <p className="text-[11px] text-steel text-center">
          Authorized personnel only. 3 failed attempts trigger a 30-minute lockout.
        </p>
      </div>
    </main>
  );
}
