import type { Metadata } from "next";
import { Suspense } from "react";
import { getCachedServiceOptions } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { buildPageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import InquiryForm from "@/components/public/InquiryForm";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Contact",
    description: "Start a project with Hammad Saif Corp. Serving clients across Australia, Europe and worldwide.",
    path: "/contact",
  });
}

export default async function ContactPage() {
  const [general, formSettings, services] = await Promise.all([
    getSettings("general"),
    getSettings("form"),
    getCachedServiceOptions(),
  ]);

  const mailto = `mailto:${general.email}?subject=${encodeURIComponent(general.emailSubject)}`;
  const waHref = `https://wa.me/${general.whatsappNumber}`;

  const contactSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${siteUrl("/contact")}#webpage`,
    url: siteUrl("/contact"),
    name: `Contact ${general.legalName}`,
    description: "Start a project with Hammad Saif Corp. Serving clients across Australia, Europe and worldwide.",
    mainEntity: { "@id": `${siteUrl()}/#organization` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }} />
      <section id="inquiry" className="mx-auto max-w-7xl px-5 sm:px-8 py-16 sm:py-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Contact</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
            Let&apos;s discuss your project.
          </h1>
          <p className="text-base text-steel leading-relaxed">
            Share what you&apos;re building or improving. We review every inquiry carefully and respond within one business day.
          </p>

          <div className="space-y-4 pt-4 border-t border-white/[0.08] text-sm">
            <div className="rounded-xl glass-panel p-5 space-y-1">
              <p className="text-xs uppercase tracking-wider text-gold">Email</p>
              <a href={mailto} className="text-silver hover:text-gold transition-colors font-medium">
                {general.email}
              </a>
            </div>

            <div className="rounded-xl glass-panel p-5 space-y-1">
              <p className="text-xs uppercase tracking-wider text-gold">WhatsApp</p>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-silver hover:text-gold transition-colors font-medium"
              >
                {general.phoneDisplay} →
              </a>
            </div>

            <div className="rounded-xl glass-panel p-5 space-y-1">
              <p className="text-xs uppercase tracking-wider text-gold">Markets &amp; Availability</p>
              <p className="text-steel text-xs leading-relaxed">{general.serviceArea}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Suspense fallback={<div className="h-[460px] rounded-2xl glass-panel animate-pulse" />}>
            <InquiryForm
              services={services}
              budgetOptions={formSettings.budgetOptions}
              currency={formSettings.currency}
            />
          </Suspense>
        </div>
      </div>
    </section>
    </>
  );
}
