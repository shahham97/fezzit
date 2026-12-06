"use client";

import { useEffect, useRef, useState, useTransition, Suspense, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { captureVideoFrame, extractFaceDescriptor, loadFaceApi } from "@/lib/face-client";
import { loginAction, loginWithPinAction, type LoginActionState } from "./actions";

function LoginForm({ faceRequired }: { faceRequired: boolean }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [mode, setMode] = useState<"password" | "pin">("password");
  const [state, setState] = useState<LoginActionState>({});
  const [isPending, startTransition] = useTransition();
  const [verifying, setVerifying] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camState, setCamState] = useState<"idle" | "starting" | "ready" | "denied" | "unsupported">("idle");
  const [modelsReady, setModelsReady] = useState(!faceRequired);

  const locked = Boolean(state.lockedMinutes);
  const busy = isPending || verifying;

  async function startCamera() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCamState("unsupported");
      return;
    }
    setCamState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        await video.play().catch(() => undefined);
      }
      setCamState("ready");
    } catch {
      setCamState("denied");
    }
  }

  useEffect(() => {
    // Always request camera when face verification is enabled; also preload face models
    if (faceRequired) {
      void startCamera();
      void loadFaceApi()
        .then(() => setModelsReady(true))
        .catch(() => setModelsReady(false));
    } else {
      // Even before face enrollment, start camera if already permitted so wrong attempts capture snapshots
      if (typeof navigator !== "undefined" && navigator.permissions?.query) {
        navigator.permissions
          .query({ name: "camera" as PermissionName })
          .then((p) => {
            if (p.state === "granted") void startCamera();
          })
          .catch(() => undefined);
      }
    }

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [faceRequired]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked || busy) return;

    const form = e.currentTarget;
    const fd = new FormData(form);

    if (faceRequired && camState !== "ready") {
      setState({ error: "Front camera access is required to verify your identity before signing in." });
      void startCamera();
      return;
    }

    setVerifying(true);
    setState({});

    try {
      const video = videoRef.current;
      if (video && camState === "ready") {
        const frame = await captureVideoFrame(video, 640);
        if (frame) {
          fd.append("snapshot", new File([frame.blob], "attempt.jpg", { type: "image/jpeg" }));
          if (faceRequired) {
            const descriptor = await extractFaceDescriptor(frame.canvas);
            if (descriptor) {
              fd.append("faceDescriptor", JSON.stringify(descriptor));
            }
          }
        }
      }
    } catch {
      // Server will enforce face verification and record snapshot if available
    }

    startTransition(async () => {
      try {
        const res =
          mode === "password"
            ? await loginAction({}, fd)
            : await loginWithPinAction({}, fd);

        if (res.redirectTo) {
          streamRef.current?.getTracks().forEach((t) => t.stop());
          window.location.assign(res.redirectTo);
          return;
        }
        setState(res);
      } finally {
        setVerifying(false);
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Live Front-Camera Verification Box */}
      {faceRequired && (
        <div className="rounded-xl border border-gold/25 bg-obsidian/90 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-silver flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  camState === "ready" ? "bg-emerald-400 animate-pulse" : "bg-gold"
                }`}
              />
              Live Face Verification
            </span>
            <span className="text-steel">
              {camState === "ready"
                ? modelsReady
                  ? "Ready"
                  : "Loading face engine…"
                : camState === "starting"
                  ? "Starting camera…"
                  : "Camera required"}
            </span>
          </div>

          <div className="relative mx-auto aspect-[4/3] max-h-44 w-full overflow-hidden rounded-lg bg-black/80 border border-white/10">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`h-full w-full object-cover scale-x-[-1] ${camState === "ready" ? "opacity-100" : "opacity-0"}`}
            />
            {camState === "ready" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-28 w-24 rounded-full border border-gold/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.22)]" />
              </div>
            )}
            {camState !== "ready" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
                <p className="text-xs text-steel">
                  {camState === "denied"
                    ? "Camera permission was blocked. Allow front camera access in your browser to sign in."
                    : camState === "unsupported"
                      ? "Camera API is unavailable on this browser."
                      : "Front camera is required to verify authorized admin."}
                </p>
                {camState !== "unsupported" && (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-obsidian hover:bg-gold-light cursor-pointer"
                  >
                    Enable Front Camera
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hidden video element if faceRequired is false but camera is pre-authorized */}
      {!faceRequired && (
        <video ref={videoRef} autoPlay muted playsInline className="hidden" />
      )}

      {/* Mode switcher: Password | PIN */}
      <div className="grid grid-cols-2 rounded-lg border border-white/10 bg-obsidian p-1 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode("password");
            setState((prev) => (prev.lockedMinutes ? prev : {}));
          }}
          className={`rounded-md py-2 font-medium transition cursor-pointer ${
            mode === "password" ? "bg-gold text-obsidian" : "text-steel hover:text-silver"
          }`}
        >
          Email &amp; Password
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("pin");
            setState((prev) => (prev.lockedMinutes ? prev : {}));
          }}
          className={`rounded-md py-2 font-medium transition cursor-pointer ${
            mode === "pin" ? "bg-gold text-obsidian" : "text-steel hover:text-silver"
          }`}
        >
          Quick PIN
        </button>
      </div>

      {mode === "password" ? (
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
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
              disabled={locked || busy}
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
              disabled={locked || busy}
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-sm text-silver focus:outline-none focus:border-gold disabled:opacity-50"
            />
          </div>

          {state.error && (
            <div className="rounded-lg border border-red-400/35 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200 space-y-1">
              <p>{state.error}</p>
              {typeof state.remainingAttempts === "number" && state.remainingAttempts > 0 && (
                <p className="text-[11px] text-red-300/90 font-medium">
                  Remaining attempts: {state.remainingAttempts} of 3 (shared across Password &amp; PIN)
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || locked || (faceRequired && (camState !== "ready" || !modelsReady))}
            className="w-full rounded-xl bg-gold text-obsidian font-semibold py-2.5 text-sm hover:bg-gold-light transition disabled:opacity-60 cursor-pointer"
          >
            {locked
              ? `Locked (${state.lockedMinutes ?? 30}m)`
              : busy
                ? faceRequired
                  ? "Verifying face & credentials…"
                  : "Signing in…"
                : faceRequired
                  ? "Verify Face & Sign In"
                  : "Sign In"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="admin-pin" className="block text-xs font-medium text-silver/90 mb-1.5">
              Admin Security PIN
            </label>
            <input
              id="admin-pin"
              name="pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              maxLength={8}
              required
              disabled={locked || busy}
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              className="w-full rounded-lg bg-obsidian border border-white/12 px-3.5 py-2.5 text-center text-lg tracking-[0.45em] font-mono text-silver focus:outline-none focus:border-gold disabled:opacity-50"
            />
            <p className="mt-1.5 text-[11px] text-steel">
              Enter your 4–8 digit numeric PIN. Failed Password and PIN attempts share the 3-attempt limit.
            </p>
          </div>

          {state.error && (
            <div className="rounded-lg border border-red-400/35 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200 space-y-1">
              <p>{state.error}</p>
              {typeof state.remainingAttempts === "number" && state.remainingAttempts > 0 && (
                <p className="text-[11px] text-red-300/90 font-medium">
                  Remaining attempts: {state.remainingAttempts} of 3 (shared across Password &amp; PIN)
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || locked || (faceRequired && (camState !== "ready" || !modelsReady))}
            className="w-full rounded-xl bg-gold text-obsidian font-semibold py-2.5 text-sm hover:bg-gold-light transition disabled:opacity-60 cursor-pointer"
          >
            {locked
              ? `Locked (${state.lockedMinutes ?? 30}m)`
              : busy
                ? faceRequired
                  ? "Verifying face & PIN…"
                  : "Verifying PIN…"
                : faceRequired
                  ? "Verify Face & Sign In with PIN"
                  : "Sign In with PIN"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginClient({ faceRequired }: { faceRequired: boolean }) {
  return (
    <div className="min-h-screen bg-obsidian flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-md rounded-2xl glass-panel p-8 border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <img src="/brand/hs-logo-dark.svg" alt="Hammad Saif Corp." className="h-9 w-9" />
          <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-gold">
            Admin Portal
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver">Sign in to Hammad Saif Corp.</h1>
        <p className="mt-1 text-xs text-steel mb-6">
          {faceRequired
            ? "Authorized personnel only. Password or PIN + live front-camera face verification required."
            : "Authorized personnel only. Protected by 3-attempt lockout & audit logging."}
        </p>
        <Suspense fallback={<div className="h-44" />}>
          <LoginForm faceRequired={faceRequired} />
        </Suspense>
      </div>
    </div>
  );
}
