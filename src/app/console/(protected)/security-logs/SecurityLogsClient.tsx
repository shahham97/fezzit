"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/lib/utils";
import { clearFailedAttemptsAction, deleteLoginAttemptAction } from "./actions";

type AttemptItem = {
  id: string;
  method: string;
  emailAttempted: string | null;
  ipHash: string;
  userAgent: string | null;
  success: boolean;
  attemptNumber: number;
  lockedUntil: string | null;
  snapshotUrl: string | null;
  createdAt: string;
};

export default function SecurityLogsClient({ attempts }: { attempts: AttemptItem[] }) {
  const router = useRouter();
  const [camStatus, setCamStatus] = useState<"unknown" | "granted" | "prompt" | "denied">("unknown");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const saved = typeof window !== "undefined" && window.localStorage.getItem("fz_cam_authorized") === "1";
    if (saved) setCamStatus("granted");
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "camera" as PermissionName })
        .then((p) => {
          setCamStatus(p.state as "granted" | "prompt" | "denied");
          if (p.state === "granted") window.localStorage.setItem("fz_cam_authorized", "1");
          p.onchange = () => setCamStatus(p.state as "granted" | "prompt" | "denied");
        })
        .catch(() => {
          if (!saved) setCamStatus("prompt");
        });
    }
  }, []);

  async function authorizeCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      stream.getTracks().forEach((t) => t.stop());
      window.localStorage.setItem("fz_cam_authorized", "1");
      setCamStatus("granted");
    } catch {
      window.localStorage.removeItem("fz_cam_authorized");
      setCamStatus("denied");
    }
  }

  const failed = attempts.filter((a) => !a.success);
  const withPhotos = failed.filter((a) => Boolean(a.snapshotUrl));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Intrusion Audit</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Security Logs &amp; Captures</h1>
          <p className="text-xs text-steel mt-1">
            Tracks failed password &amp; PIN sign-in attempts, 30-minute lockouts, and front-camera snapshots on authorized devices.
          </p>
        </div>
        {failed.length > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm("Clear all failed login records?")) {
                start(async () => {
                  await clearFailedAttemptsAction();
                  router.refresh();
                });
              }
            }}
            className="rounded-lg border border-red-400/35 px-3.5 py-2 text-xs text-red-300 hover:bg-red-950/40 cursor-pointer"
          >
            Clear Failed Logs
          </button>
        )}
      </div>

      {/* Camera Authorization Card */}
      <div className="rounded-2xl glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-gold/25">
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-sm text-silver">
            Device Front-Camera Capture:{" "}
            <span
              className={
                camStatus === "granted"
                  ? "text-emerald-400"
                  : camStatus === "denied"
                    ? "text-red-400"
                    : "text-gold"
              }
            >
              {camStatus === "granted"
                ? "Authorized on this browser"
                : camStatus === "denied"
                  ? "Blocked in browser settings"
                  : "Not yet authorized on this browser"}
            </span>
          </p>
          <p className="text-steel">
            Browsers require one-time camera permission on a device before snapshots can be captured on failed logins. Authorize once on your admin device to enable automatic capture.
          </p>
        </div>
        {camStatus !== "granted" && (
          <button
            type="button"
            onClick={authorizeCamera}
            className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 cursor-pointer shrink-0"
          >
            Authorize This Device Camera
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl glass-panel p-5">
          <p className="text-xs text-steel">Failed Login Attempts</p>
          <p className="mt-1 font-display text-2xl font-semibold text-silver">{failed.length}</p>
        </div>
        <div className="rounded-2xl glass-panel p-5">
          <p className="text-xs text-steel">Captured Camera Snapshots</p>
          <p className="mt-1 font-display text-2xl font-semibold text-gold">{withPhotos.length}</p>
        </div>
        <div className="rounded-2xl glass-panel p-5">
          <p className="text-xs text-steel">Lockout Policy</p>
          <p className="mt-1 font-display text-lg font-semibold text-silver">3 Collective Fails → 30m</p>
        </div>
      </div>

      {/* Captured Photos Gallery */}
      {withPhotos.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-base font-semibold text-silver">Captured Snapshots</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {withPhotos.map((a) => (
              <div key={a.id} className="rounded-xl glass-panel overflow-hidden border border-white/10">
                <button
                  type="button"
                  onClick={() => setLightboxUrl(a.snapshotUrl)}
                  className="block w-full aspect-[4/3] bg-obsidian overflow-hidden cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.snapshotUrl!} alt="Failed login capture" className="w-full h-full object-cover" />
                </button>
                <div className="p-3 text-[11px] space-y-1">
                  <p className="font-medium text-silver">
                    {a.method} · Attempt {a.attemptNumber}/3
                  </p>
                  <p className="text-steel">{formatDateTime(a.createdAt)}</p>
                  {a.emailAttempted && <p className="text-steel truncate">{a.emailAttempted}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Audit Table */}
      <div className="rounded-2xl glass-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] text-steel uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">Photo</th>
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Result</th>
              <th className="py-3 px-4">Attempted Email</th>
              <th className="py-3 px-4">Device / Browser</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {attempts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-steel">No login attempts recorded yet.</td>
              </tr>
            ) : (
              attempts.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4">
                    {a.snapshotUrl ? (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(a.snapshotUrl)}
                        className="h-10 w-14 rounded overflow-hidden border border-gold/40 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={a.snapshotUrl} alt="Capture" className="h-full w-full object-cover" />
                      </button>
                    ) : (
                      <span className="text-steel">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-steel">{formatDateTime(a.createdAt)}</td>
                  <td className="py-3 px-4">
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-mono text-silver">
                      {a.method}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {a.success ? (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] text-emerald-300">
                        SUCCESS
                      </span>
                    ) : a.lockedUntil ? (
                      <span className="rounded-full bg-red-500/20 border border-red-400/40 px-2.5 py-0.5 text-[10px] text-red-200">
                        LOCKED (3/3)
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[10px] text-amber-200">
                        FAILED ({a.attemptNumber}/3)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-silver/90">{a.emailAttempted ?? "—"}</td>
                  <td className="py-3 px-4 text-steel max-w-xs truncate" title={a.userAgent ?? ""}>
                    {a.userAgent ?? "—"}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          await deleteLoginAttemptAction(a.id);
                          router.refresh();
                        })
                      }
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="max-w-2xl w-full rounded-2xl overflow-hidden border border-gold/40 bg-obsidian">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxUrl} alt="Captured snapshot" className="w-full h-auto" />
          </div>
        </div>
      )}
    </div>
  );
}
