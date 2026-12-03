"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const CONSENT_KEY = "fz_analytics_consent";
const VISITOR_KEY = "fz_visitor_id";
const SESSION_KEY = "fz_session_id";

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function AnalyticsAndConsent({
  enabled,
  requireConsent,
}: {
  enabled: boolean;
  requireConsent: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [consent, setConsent] = useState<"granted" | "denied" | "unset">("unset");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = window.localStorage.getItem(CONSENT_KEY);
    if (saved === "granted" || saved === "denied") {
      setConsent(saved);
    }
  }, []);

  const canTrack = enabled && (!requireConsent || consent === "granted");

  useEffect(() => {
    if (!mounted || !canTrack) return;

    let visitorId = window.localStorage.getItem(VISITOR_KEY);
    if (!visitorId) {
      visitorId = uid();
      window.localStorage.setItem(VISITOR_KEY, visitorId);
    }
    let sessionId = window.sessionStorage.getItem(SESSION_KEY);
    if (!sessionId) {
      sessionId = uid();
      window.sessionStorage.setItem(SESSION_KEY, sessionId);
    }

    const payload = {
      sessionId,
      visitorId,
      type: "pageview" as const,
      path: pathname || "/",
      referrer: document.referrer || undefined,
      utmSource: searchParams.get("utm_source") || undefined,
      utmMedium: searchParams.get("utm_medium") || undefined,
      utmCampaign: searchParams.get("utm_campaign") || undefined,
    };

    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  }, [mounted, canTrack, pathname, searchParams]);

  const choose = (value: "granted" | "denied") => {
    window.localStorage.setItem(CONSENT_KEY, value);
    setConsent(value);
  };

  if (!mounted || !enabled || !requireConsent || consent !== "unset") return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preference"
      className="fixed bottom-5 left-5 right-20 sm:right-auto sm:max-w-md z-40 rounded-xl glass-panel p-4 shadow-2xl border border-white/12"
    >
      <p className="text-xs text-silver/90 leading-relaxed">
        We use privacy-conscious first-party analytics (no ad trackers) to understand site performance. See our{" "}
        <Link href="/cookie-policy" className="text-gold underline underline-offset-2">
          Cookie Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => choose("granted")}
          className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-semibold text-obsidian hover:opacity-90 transition cursor-pointer"
        >
          Accept analytics
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="rounded-lg border border-white/15 px-3.5 py-1.5 text-xs text-silver/85 hover:border-white/30 transition cursor-pointer"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
