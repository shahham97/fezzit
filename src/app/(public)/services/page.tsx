import type { Metadata } from "next";
import Link from "next/link";
import { getCachedServicesCatalogue } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { formatMoney } from "@/lib/utils";
import ServiceIcon from "@/components/public/ServiceIcon";
import CtaSection from "@/components/public/CtaSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Web development, custom web applications, Shopify, WordPress, technical SEO and workflow automation services for businesses in Australia and Europe.",
  alternates: { canonical: siteUrl("/services") },
};

function pricingLabel(s: {
  showPricing: boolean;
  pricingType: string;
  priceFrom: number | null;
  priceTo: number | null;
  currency: string;
}): string | null {
  if (!s.showPricing) return null;
  const from = s.priceFrom;
  const to = s.priceTo;
  if (s.pricingType === "STARTING" && from) return `From ${formatMoney(from, s.currency)}`;
  if (s.pricingType === "FIXED" && from) return formatMoney(from, s.currency);
  if (s.pricingType === "RANGE" && from && to) return `${formatMoney(from, s.currency)} – ${formatMoney(to, s.currency)}`;
  return "Request a Quote";
}

export default async function ServicesPage() {
  const { categories, uncategorized } = await getCachedServicesCatalogue();

  const groups = [
    ...categories.filter((c) => c.services.length > 0),
    ...(uncategorized.length > 0
      ? [{ id: "other", name: "Additional Services", description: null, services: uncategorized }]
      : []),
  ];

  return (
    <>
      <section className="border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Our Services</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
            Digital engineering, search visibility &amp; automation.
          </h1>
          <p className="text-base text-steel leading-relaxed">
            Every engagement is scoped honestly around business outcomes — built for speed, maintainability and long-term growth across Australia and Europe.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16 space-y-20">
        {groups.map((group) => (
          <section key={group.id} className="space-y-6">
            <div className="border-b border-white/[0.07] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver">{group.name}</h2>
                {group.description && <p className="mt-1 text-sm text-steel">{group.description}</p>}
              </div>
              <span className="text-xs text-steel">{group.services.length} services</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {group.services.map((svc) => {
                const price = pricingLabel(svc);
                return (
                  <Link
                    key={svc.id}
                    href={`/services/${svc.slug}`}
                    className="group rounded-2xl glass-panel glass-panel-hover p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold border border-gold/20">
                          <ServiceIcon name={svc.icon} className="w-5 h-5" />
                        </div>
                        {price && (
                          <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[11px] font-medium text-gold">
                            {price}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-5 font-display text-lg font-semibold text-silver group-hover:text-gold transition-colors">
                        {svc.name}
                      </h3>
                      <p className="mt-2 text-sm text-steel leading-relaxed">{svc.summary}</p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-silver/80 group-hover:text-gold transition-colors">
                      <span>View details</span>
                      <span aria-hidden>→</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <CtaSection />
    </>
  );
}
