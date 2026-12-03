import Link from "next/link";
import { Suspense } from "react";
import { getCachedServiceOptions } from "@/lib/cache";
import { getSettings } from "@/lib/settings";
import InquiryForm from "@/components/public/InquiryForm";

export default async function CtaSection({ defaultServiceSlug }: { defaultServiceSlug?: string }) {
  const [cta, formSettings, services] = await Promise.all([
    getSettings("cta"),
    getSettings("form"),
    getCachedServiceOptions(),
  ]);

  return (
    <section id="inquiry" className="relative border-t border-white/[0.07] py-24 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[720px] rounded-full opacity-20 blur-3xl"
        style={{ background: "radial-gradient(circle, #C6A875 0%, transparent 70%)" }}
      />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Start a conversation</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-silver leading-tight">
            {cta.heading}
          </h2>
          <p className="text-base text-steel leading-relaxed">{cta.text}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={cta.primary.href}
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian hover:opacity-90 transition"
            >
              {cta.primary.label}
            </Link>
            <Link
              href={cta.secondary.href}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 text-sm text-silver hover:border-gold/50 transition"
            >
              {cta.secondary.label}
            </Link>
          </div>
          <div className="pt-4 border-t border-white/[0.07] grid grid-cols-2 gap-4 text-xs text-steel">
            <div>
              <p className="text-silver font-medium">Primary Markets</p>
              <p className="mt-0.5">Australia &amp; Europe</p>
            </div>
            <div>
              <p className="text-silver font-medium">Response Time</p>
              <p className="mt-0.5">Within 1 business day</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Suspense fallback={<div className="h-[460px] rounded-2xl glass-panel animate-pulse" />}>
            <InquiryForm
              services={services}
              budgetOptions={formSettings.budgetOptions}
              currency={formSettings.currency}
              defaultServiceSlug={defaultServiceSlug}
            />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
