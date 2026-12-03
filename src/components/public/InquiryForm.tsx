"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export type ServiceOption = { id: string; name: string; slug: string };

function newKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

export default function InquiryForm({
  services,
  budgetOptions,
  defaultServiceSlug,
  currency,
}: {
  services: ServiceOption[];
  budgetOptions: string[];
  defaultServiceSlug?: string;
  currency: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryServiceSlug = searchParams.get("service") ?? defaultServiceSlug ?? "";

  const matchedService = services.find((s) => s.slug === queryServiceSlug)?.id ?? "";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState(matchedService);
  const [budget, setBudget] = useState(budgetOptions[1] ?? budgetOptions[0] ?? "");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [idempotencyKey, setIdempotencyKey] = useState(() => newKey());

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (matchedService && !serviceId) setServiceId(matchedService);
  }, [matchedService, serviceId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2) errs.fullName = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Please enter a valid email address.";
    if (phone.trim().length < 6) errs.phone = "Please enter a valid phone number.";
    if (!serviceId) errs.serviceId = "Please choose the service you need.";
    if (!budget) errs.budget = "Please select an estimated budget.";

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setStatus("error");
      setFeedback("Please review the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          serviceId,
          budget,
          message: message.trim(),
          website,
          idempotencyKey,
          sourcePage: pathname || "/",
          referrer: typeof document !== "undefined" ? document.referrer : undefined,
          utmSource: searchParams.get("utm_source") || undefined,
          utmMedium: searchParams.get("utm_medium") || undefined,
          utmCampaign: searchParams.get("utm_campaign") || undefined,
          utmTerm: searchParams.get("utm_term") || undefined,
          utmContent: searchParams.get("utm_content") || undefined,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> };
      if (!res.ok || !json.ok) {
        setFieldErrors(json.fieldErrors ?? {});
        setStatus("error");
        setFeedback(json.error ?? "Something went wrong. Please try again.");
        return;
      }
      setStatus("success");
      setFeedback(json.message ?? "Thank you — your project inquiry has been received.");
      setFullName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setIdempotencyKey(newKey());
    } catch {
      setStatus("error");
      setFeedback("Network error while sending your inquiry. Please check your connection and try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl glass-panel p-8 border border-gold/35 space-y-4">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h3 className="font-display text-xl font-semibold text-silver">Inquiry received</h3>
        <p className="text-sm text-silver/80 leading-relaxed">{feedback}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="text-xs font-medium text-gold hover:underline cursor-pointer"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  const inputClass = (field: string) =>
    `w-full rounded-lg bg-obsidian/90 border px-3.5 py-2.5 text-sm text-silver placeholder:text-steel/60 focus:outline-none focus:border-gold transition ${
      fieldErrors[field] ? "border-red-400/70" : "border-white/12"
    }`;

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-2xl glass-panel p-6 sm:p-8 space-y-5">
      {/* Honeypot field — hidden from humans */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="fz-website">Website</label>
        <input
          id="fz-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="inq-name" className="block text-xs font-medium text-silver/90 mb-1.5">
            Full Name <span className="text-gold">*</span>
          </label>
          <input
            id="inq-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            className={inputClass("fullName")}
          />
          {fieldErrors.fullName && <p className="mt-1 text-xs text-red-400">{fieldErrors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="inq-email" className="block text-xs font-medium text-silver/90 mb-1.5">
            Email Address <span className="text-gold">*</span>
          </label>
          <input
            id="inq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className={inputClass("email")}
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="inq-phone" className="block text-xs font-medium text-silver/90 mb-1.5">
            Phone Number <span className="text-gold">*</span>
          </label>
          <input
            id="inq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+61 400 000 000"
            className={inputClass("phone")}
          />
          {fieldErrors.phone && <p className="mt-1 text-xs text-red-400">{fieldErrors.phone}</p>}
        </div>

        <div>
          <label htmlFor="inq-budget" className="block text-xs font-medium text-silver/90 mb-1.5">
            Estimated Project Budget ({currency}) <span className="text-gold">*</span>
          </label>
          <select
            id="inq-budget"
            required
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={inputClass("budget")}
          >
            <option value="">Select budget range</option>
            {budgetOptions.map((opt) => (
              <option key={opt} value={opt} className="bg-obsidian text-silver">
                {opt}
              </option>
            ))}
          </select>
          {fieldErrors.budget && <p className="mt-1 text-xs text-red-400">{fieldErrors.budget}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="inq-service" className="block text-xs font-medium text-silver/90 mb-1.5">
          Required Service <span className="text-gold">*</span>
        </label>
        <select
          id="inq-service"
          required
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          className={inputClass("serviceId")}
        >
          <option value="">Choose a service</option>
          {services.map((svc) => (
            <option key={svc.id} value={svc.id} className="bg-obsidian text-silver">
              {svc.name}
            </option>
          ))}
        </select>
        {fieldErrors.serviceId && <p className="mt-1 text-xs text-red-400">{fieldErrors.serviceId}</p>}
      </div>

      <div>
        <label htmlFor="inq-message" className="block text-xs font-medium text-silver/90 mb-1.5">
          Project Description <span className="text-steel font-normal">(Optional)</span>
        </label>
        <textarea
          id="inq-message"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your business, goals, timeline or current website URL..."
          className={inputClass("message")}
        />
      </div>

      {status === "error" && feedback && (
        <div role="alert" className="rounded-lg border border-red-400/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200">
          {feedback}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-steel">We reply within one business day. Your details stay private.</p>
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-obsidian hover:opacity-90 disabled:opacity-60 transition cursor-pointer shrink-0"
        >
          {status === "submitting" ? "Sending inquiry..." : "Submit Project Inquiry"}
        </button>
      </div>
    </form>
  );
}
