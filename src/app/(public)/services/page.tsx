import type { Metadata } from "next";
import Link from "next/link";
import { getCachedServicesCatalogue } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { buildPageMetadata } from "@/lib/seo";
import { formatMoney } from "@/lib/utils";
import ServiceIcon from "@/components/public/ServiceIcon";
import CtaSection from "@/components/public/CtaSection";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Services",
    description:
      "Web development, custom web applications, Shopify, WordPress, technical SEO and workflow automation services for businesses in Australia and Europe.",
    path: "/services",
  });
}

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

  const faqs = [
    {
      q: "Which regions and time zones does Hammad Saif Corp. serve?",
      a: "We work remotely with businesses primarily across Australia and Europe, as well as global clients. All milestones, demos, and communications are scheduled smoothly around your local business hours.",
    },
    {
      q: "How do you structure project pricing and timelines?",
      a: "Every engagement begins with a clear written scope covering deliverables, milestones, timeline, and transparent fixed or milestone-based pricing before engineering begins.",
    },
    {
      q: "Do your websites include technical SEO and performance optimization?",
      a: "Yes. Every site is engineered with server-side rendering, semantic HTML, structured JSON-LD data, clean canonical URLs, XML sitemaps, and Core Web Vitals optimization from day one.",
    },
    {
      q: "Can you automate our CRM, leads, and internal workflows?",
      a: "Yes. We build reliable automations using GoHighLevel, n8n, Zapier, Make.com, and custom API integrations so leads, emails, and operational data flow automatically without manual entry.",
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const allServices = groups.flatMap((g) => g.services);

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl("/services")}#webpage`,
    url: siteUrl("/services"),
    name: "Services",
    description:
      "Web development, custom web applications, Shopify, WordPress, technical SEO and workflow automation services for businesses in Australia and Europe.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: allServices.map((svc, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: svc.name,
        url: siteUrl(`/services/${svc.slug}`),
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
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

      {/* Frequently Asked Questions */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">FAQ</p>
            <h2 className="font-display text-3xl font-semibold text-silver">Common questions</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-2xl glass-panel p-6 space-y-2">
                <h3 className="font-display text-base font-semibold text-silver">{f.q}</h3>
                <p className="text-sm text-steel leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
