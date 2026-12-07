"use client";

import { useCallback, useEffect, useRef, useState, Suspense, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  canvasToJpegBlob,
  captureVideoCanvas,
  extractFaceDescriptor,
  loadFaceApi,
  warmupFaceApi,
} from "@/lib/face-client";
import { loginAction, loginWithPinAction, type LoginActionState } from "./actions";

const LIVE_FACE_MAX_AGE_MS = 3500;
const BACKGROUND_SCAN_INTERVAL_MS = 1400;

function uploadAttemptSnapshot(attemptToken: string, canvas: HTMLCanvasElement) {
  void canvasToJpegBlob(canvas, 0.72)
    .then((blob) => {
      if (!blob || blob.size === 0) return;
      const body = new FormData();
      body.append("attemptToken", attemptToken);
      body.append("image", new File([blob], "attempt.jpg", { type: "image/jpeg" }));
      return fetch("/api/admin/login-snapshot", {
        method: "POST",
        body,
        keepalive: blob.size < 60_000,
      });
    })
    .catch(() => undefined);
}

function LoginForm({ faceRequired }: { faceRequired: boolean }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [mode, setMode] = useState<"password" | "pin">("password");
  const [state, setState] = useState<LoginActionState>({});
  const [verifying, setVerifying] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveFaceRef = useRef<{ descriptor: number[]; capturedAt: number } | null>(null);
  const inFlightScanRef = useRef<Promise<number[] | null> | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verifyingRef = useRef(false);
  const mountedRef = useRef(true);

  const [camState, setCamState] = useState<"idle" | "starting" | "ready" | "denied" | "unsupported">("idle");
  const [modelsReady, setModelsReady] = useState(!faceRequired);
  const [faceDetected, setFaceDetected] = useState(false);

  const locked = Boolean(state.lockedMinutes);
  const busy = verifying;

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async (isCancelled?: () => boolean) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCamState("unsupported");
      return;
    }
    stopStream();
    setCamState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } },
        audio: false,
      });
      if (isCancelled?.() || !mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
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
      if (!isCancelled?.() && mountedRef.current) {
        setCamState("ready");
      }
    } catch {
      if (!isCancelled?.() && mountedRef.current) {
        setCamState("denied");
      }
    }
  }, [stopStream]);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    const isCancelled = () => cancelled;

    // Always request camera when face verification is enabled; also preload face models
    if (faceRequired) {
      void startCamera(isCancelled);
      void loadFaceApi()
        .then(() => {
          if (!cancelled) setModelsReady(true);
        })
        .catch(() => {
          if (!cancelled) setModelsReady(false);
        });
    } else {
      // Even before face enrollment, start camera if already permitted so wrong attempts capture snapshots
      if (typeof navigator !== "undefined" && navigator.permissions?.query) {
        navigator.permissions
          .query({ name: "camera" as PermissionName })
          .then((p) => {
            if (!cancelled && p.state === "granted") void startCamera(isCancelled);
          })
          .catch(() => undefined);
      }
    }

    return () => {
      cancelled = true;
      mountedRef.current = false;
      stopStream();
    };
  }, [faceRequired, startCamera, stopStream]);

  useEffect(() => {
    if (!faceRequired || camState !== "ready" || !modelsReady || locked) return;

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let warmedOnce = false;

    const runScanLoop = async () => {
      if (cancelled) return;
      if (!document.hidden && !verifyingRef.current && videoRef.current) {
        if (!scanCanvasRef.current) {
          scanCanvasRef.current = document.createElement("canvas");
        }
        const canvas = captureVideoCanvas(videoRef.current, 320, scanCanvasRef.current);
        if (canvas) {
          const scanPromise = extractFaceDescriptor(canvas, { fast: true })
            .then((descriptor) => {
              if (cancelled) return descriptor;
              if (descriptor) {
                liveFaceRef.current = { descriptor, capturedAt: Date.now() };
                setFaceDetected(true);
              } else {
                if (!warmedOnce) {
                  warmedOnce = true;
                  void warmupFaceApi();
                }
                if (!liveFaceRef.current || Date.now() - liveFaceRef.current.capturedAt > LIVE_FACE_MAX_AGE_MS) {
                  setFaceDetected(false);
                }
              }
              return descriptor;
            })
            .catch(() => null)
            .finally(() => {
              if (inFlightScanRef.current === scanPromise) {
                inFlightScanRef.current = null;
              }
            });
          inFlightScanRef.current = scanPromise;
          await scanPromise;
        }
      }
      if (!cancelled) {
        timerId = setTimeout(() => {
          void runScanLoop();
        }, BACKGROUND_SCAN_INTERVAL_MS);
      }
    };

    void runScanLoop();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [faceRequired, camState, modelsReady, locked]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked || busy || verifyingRef.current) return;

    const form = e.currentTarget;
    const fd = new FormData(form);

    if (faceRequired && camState !== "ready") {
      setState({ error: "Front camera access is required to verify your identity before signing in." });
      void startCamera();
      return;
    }

    verifyingRef.current = true;
    setVerifying(true);
    setState({});

    const video = videoRef.current;
    const snapCanvas = video && camState === "ready" ? captureVideoCanvas(video, 360) : null;

    try {
      if (faceRequired) {
        let descriptor: number[] | null = null;
        const cached = liveFaceRef.current;
        if (cached && Date.now() - cached.capturedAt <= LIVE_FACE_MAX_AGE_MS) {
          descriptor = cached.descriptor;
        } else if (inFlightScanRef.current) {
          descriptor = await inFlightScanRef.current;
        }
        if (!descriptor && snapCanvas) {
          descriptor = await extractFaceDescriptor(snapCanvas);
        }
        if (descriptor) {
          fd.append("faceDescriptor", JSON.stringify(descriptor));
        }
      }
    } catch {
      // Server will enforce face verification and return attemptToken if failed
    }

    try {
      const res =
        mode === "password"
          ? await loginAction({}, fd)
          : await loginWithPinAction({}, fd);

      if (res.redirectTo) {
        stopStream();
        window.location.assign(res.redirectTo);
        return;
      }

      liveFaceRef.current = null;
      setFaceDetected(false);
      setState(res);

      if (res.attemptToken && snapCanvas) {
        uploadAttemptSnapshot(res.attemptToken, snapCanvas);
      }
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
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
                  ? faceDetected
                    ? "Face Ready"
                    : "Ready"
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
