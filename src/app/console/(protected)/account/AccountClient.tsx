"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { captureVideoFrame, extractFaceDescriptor, loadFaceApi, warmupFaceApi } from "@/lib/face-client";
import {
  changePasswordAction,
  disableFaceAction,
  enrollFaceAction,
  setPinAction,
} from "@/app/console/login/actions";

type Props = {
  faceAuthEnabled: boolean;
  enrolledCount: number;
  referencePhotoUrl: string | null;
};

type Sample = {
  descriptor: number[];
  previewUrl: string;
  blob: Blob;
};

export default function AccountClient({ faceAuthEnabled, enrolledCount, referencePhotoUrl }: Props) {
  const router = useRouter();
  const [pwState, pwAction, pwPending] = useActionState(changePasswordAction, {});
  const [pinState, pinAction, pinPending] = useActionState(setPinAction, {});
  const [disableState, disableAction, disablePending] = useActionState(disableFaceAction, {});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [faceMsg, setFaceMsg] = useState<{ type: "ok" | "err" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showDisable, setShowDisable] = useState(false);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function startCamera() {
    setFaceMsg({ type: "info", text: "Starting camera & loading face recognition engine…" });
    try {
      const [stream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        }),
        loadFaceApi().then(() => {
          setModelsReady(true);
          void warmupFaceApi();
        }),
      ]);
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
      setCamActive(true);
      setFaceMsg({
        type: "info",
        text: "Camera ready. Look straight at the camera and click 'Capture Live Sample' (capture 1–3 angles for best accuracy).",
      });
    } catch {
      setFaceMsg({
        type: "err",
        text: "Could not access front camera. Please allow camera permission in your browser.",
      });
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamActive(false);
  }

  async function captureSample() {
    const video = videoRef.current;
    if (!video || !camActive) return;
    setBusy(true);
    setFaceMsg(null);
    try {
      const frame = await captureVideoFrame(video, 640);
      if (!frame) {
        setFaceMsg({ type: "err", text: "Camera frame not ready yet. Try again in a moment." });
        return;
      }
      const descriptor = await extractFaceDescriptor(frame.canvas);
      if (!descriptor) {
        setFaceMsg({
          type: "err",
          text: "No clear face detected. Make sure your face is well-lit and centered, then try again.",
        });
        return;
      }
      const previewUrl = URL.createObjectURL(frame.blob);
      setSamples((prev) => [...prev.slice(-2), { descriptor, previewUrl, blob: frame.blob }]);
      setFaceMsg({
        type: "ok",
        text: "Face captured! You can capture up to 3 angles or click 'Save & Enable Mandatory Face Login' now.",
      });
    } catch {
      setFaceMsg({ type: "err", text: "Face extraction failed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setBusy(true);
    setFaceMsg({ type: "info", text: "Analyzing uploaded photo…" });
    try {
      await loadFaceApi();
      setModelsReady(true);
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Invalid image"));
      });
      const descriptor = await extractFaceDescriptor(img);
      if (!descriptor) {
        URL.revokeObjectURL(url);
        setFaceMsg({
          type: "err",
          text: "No clear face detected in that photo. Use a well-lit front-facing photo.",
        });
        return;
      }
      setSamples((prev) => [...prev.slice(-2), { descriptor, previewUrl: url, blob: file }]);
      setFaceMsg({
        type: "ok",
        text: "Photo face extracted! Click 'Save & Enable Mandatory Face Login' to activate.",
      });
    } catch {
      setFaceMsg({ type: "err", text: "Could not process uploaded photo." });
    } finally {
      setBusy(false);
    }
  }

  async function saveEnrollment() {
    if (samples.length === 0) return;
    setBusy(true);
    setFaceMsg(null);
    try {
      const fd = new FormData();
      fd.append("descriptors", JSON.stringify(samples.map((s) => s.descriptor)));
      fd.append("referencePhoto", new File([samples[0].blob], "admin-ref.jpg", { type: "image/jpeg" }));
      const res = await enrollFaceAction(fd);
      if (res.error) {
        setFaceMsg({ type: "err", text: res.error });
        return;
      }
      stopCamera();
      setSamples([]);
      setFaceMsg({
        type: "ok",
        text: "Mandatory Face Verification is now ACTIVE on all devices! Every login now requires Password/PIN + your live face.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10 max-w-5xl">
      {/* Mandatory Face Verification Enrollment */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Biometric Access Control</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
              Mandatory Live Face Verification
            </h1>
            <p className="text-xs text-steel mt-1">
              Requires Password/PIN + a live front-camera face match on every device. Any failed password, PIN, or non-matching face automatically saves the live photo to Security Logs.
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
              faceAuthEnabled
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "border-gold/40 bg-gold/10 text-gold"
            }`}
          >
            {faceAuthEnabled ? `Active (${enrolledCount} sample${enrolledCount === 1 ? "" : "s"})` : "Not Enrolled Yet"}
          </span>
        </div>

        <div className="rounded-2xl glass-panel p-6 border border-gold/25 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Live Camera Preview */}
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-obsidian border border-white/12">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`h-full w-full object-cover scale-x-[-1] ${camActive ? "opacity-100" : "opacity-0"}`}
                />
                {camActive && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-36 rounded-full border-2 border-gold/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
                  </div>
                )}
                {!camActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    {referencePhotoUrl ? (
                      <img
                        src={referencePhotoUrl}
                        alt="Enrolled admin reference"
                        className="h-24 w-24 rounded-full object-cover border-2 border-emerald-400/60"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-full border border-gold/40 bg-gold/10 flex items-center justify-center text-gold text-xs font-semibold">
                        FACE
                      </div>
                    )}
                    <p className="text-xs text-steel">
                      {faceAuthEnabled
                        ? "Your reference face is enrolled. Start camera to re-enroll or add better angles."
                        : "Start this device's front camera to capture your live reference photo."}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {!camActive ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void startCamera()}
                    className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:bg-gold-light cursor-pointer"
                  >
                    Start This Device Camera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy || !modelsReady}
                      onClick={() => void captureSample()}
                      className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:bg-gold-light disabled:opacity-60 cursor-pointer"
                    >
                      {busy ? "Detecting face…" : `Capture Live Sample (${samples.length}/3)`}
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-steel hover:text-silver cursor-pointer"
                    >
                      Stop Camera
                    </button>
                  </>
                )}

                <label className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-silver hover:border-gold/50 cursor-pointer">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Captured Samples & Save */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-silver">Captured Reference Samples</h3>
                <p className="text-xs text-steel mt-0.5">
                  Capture 1 to 3 clear front-facing samples (e.g. straight-on, slight left, slight right) or upload a clear photo.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((idx) => {
                  const s = samples[idx];
                  return (
                    <div
                      key={idx}
                      className="aspect-square rounded-xl border border-white/10 bg-obsidian overflow-hidden flex items-center justify-center relative"
                    >
                      {s ? (
                        <>
                          <img src={s.previewUrl} alt={`Sample ${idx + 1}`} className="h-full w-full object-cover" />
                          <span className="absolute bottom-1 right-1 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-obsidian">
                            ✓
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] text-steel/60">Sample {idx + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {faceMsg && (
                <p
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    faceMsg.type === "ok"
                      ? "border-emerald-400/35 bg-emerald-950/35 text-emerald-200"
                      : faceMsg.type === "err"
                        ? "border-red-400/35 bg-red-950/35 text-red-200"
                        : "border-gold/35 bg-gold/10 text-silver"
                  }`}
                >
                  {faceMsg.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy || samples.length === 0}
                  onClick={() => void saveEnrollment()}
                  className="rounded-lg bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-emerald-300 disabled:opacity-40 cursor-pointer"
                >
                  {busy ? "Saving…" : "Save & Enable Mandatory Face Login"}
                </button>
                {samples.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSamples([])}
                    className="text-xs text-steel hover:text-silver cursor-pointer"
                  >
                    Clear Samples
                  </button>
                )}
              </div>

              {faceAuthEnabled && (
                <div className="pt-3 border-t border-white/10">
                  {!showDisable ? (
                    <button
                      type="button"
                      onClick={() => setShowDisable(true)}
                      className="text-xs text-red-300/80 hover:text-red-300 cursor-pointer"
                    >
                      Disable mandatory face verification…
                    </button>
                  ) : (
                    <form action={disableAction} className="space-y-2.5">
                      <p className="text-xs text-steel">Confirm your password to disable mandatory face login:</p>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          name="currentPassword"
                          required
                          placeholder="Current password"
                          className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-1.5 text-xs text-silver"
                        />
                        <button
                          type="submit"
                          disabled={disablePending}
                          className="rounded-lg border border-red-400/40 bg-red-950/40 px-3 py-1.5 text-xs text-red-200 cursor-pointer"
                        >
                          {disablePending ? "Disabling…" : "Disable"}
                        </button>
                      </div>
                      {disableState.error && <p className="text-xs text-red-300">{disableState.error}</p>}
                      {disableState.ok && <p className="text-xs text-emerald-300">Face verification disabled.</p>}
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Password & PIN Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Password Update */}
        <div className="space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Security</p>
            <h2 className="font-display text-2xl font-semibold text-silver">Account Password</h2>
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
    </div>
  );
}
