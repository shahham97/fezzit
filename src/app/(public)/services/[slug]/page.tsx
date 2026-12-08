import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedServiceBySlug } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { sanitizeRichText } from "@/lib/sanitize";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo";
import { getServiceBlueprint } from "@/lib/service-sections";
import { formatMoney } from "@/lib/utils";
import ServiceIcon from "@/components/public/ServiceIcon";
import CtaSection from "@/components/public/CtaSection";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCachedServiceBySlug(slug);
  if (!data) {
    return {
      title: "Service not found",
      robots: { index: false, follow: false },
    };
  }
  const { service } = data;
  return buildPageMetadata({
    title: service.seoTitle || service.name,
    description: service.metaDescription || service.summary,
    path: `/services/${service.slug}`,
    image: service.coverImage,
  });
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCachedServiceBySlug(slug);
  if (!data) notFound();
  const { service, related } = data;

  const features = Array.isArray(service.features)
    ? service.features.filter((f): f is string => typeof f === "string")
    : [];

  const blueprint = getServiceBlueprint(service.name, service.slug, service.category?.slug);

  const from = service.priceFrom ? Number(service.priceFrom) : null;
  const to = service.priceTo ? Number(service.priceTo) : null;
  let priceDisplay = "Request a Quote";
  if (service.pricingType === "STARTING" && from) priceDisplay = `Starting from ${formatMoney(from, service.currency)}`;
  else if (service.pricingType === "FIXED" && from) priceDisplay = formatMoney(from, service.currency);
  else if (service.pricingType === "RANGE" && from && to)
    priceDisplay = `${formatMoney(from, service.currency)} – ${formatMoney(to, service.currency)}`;

  const coverUrl = absoluteUrl(service.coverImage);
  const serviceOffers =
    service.showPricing && from
      ? {
          "@type": "Offer",
          priceCurrency: service.currency,
          ...(service.pricingType === "RANGE" && to
            ? {
                priceSpecification: {
                  "@type": "PriceSpecification",
                  priceCurrency: service.currency,
                  minPrice: from,
                  maxPrice: to,
                },
              }
            : { price: from }),
        }
      : undefined;

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.summary,
    provider: { "@id": `${siteUrl()}/#organization` },
    areaServed: ["Australia", "Europe", "Worldwide"],
    url: siteUrl(`/services/${service.slug}`),
    ...(service.category?.name ? { serviceType: service.category.name } : {}),
    ...(coverUrl ? { image: coverUrl } : {}),
    ...(serviceOffers ? { offers: serviceOffers } : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Services", item: siteUrl("/services") },
      { "@type": "ListItem", position: 3, name: service.name, item: siteUrl(`/services/${service.slug}`) },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: blueprint.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Section 1 — Hero & Executive Summary */}
      <section className="relative overflow-hidden border-b border-white/[0.07] py-14 sm:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 60% at 80% 20%, rgba(198,168,117,0.09) 0%, transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 space-y-6">
          <nav aria-label="Breadcrumb" className="text-xs text-steel flex items-center gap-2">
            <Link href="/" className="hover:text-silver">Home</Link>
            <span>/</span>
            <Link href="/services" className="hover:text-silver">Services</Link>
            <span>/</span>
            <span className="text-gold">{service.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.2em] text-gold">
                <ServiceIcon name={service.icon} className="w-4 h-4" />
                <span>{service.category?.name ?? "Service"}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-silver leading-[1.1]">
                {service.name}
              </h1>
              <p className="text-base sm:text-lg text-steel leading-relaxed max-w-2xl">{service.summary}</p>
              <div className="pt-2 flex flex-wrap gap-6 text-xs text-steel border-t border-white/[0.07]">
                <div>
                  <span className="text-silver font-medium">Delivery Markets:</span> Australia, Europe &amp; Global
                </div>
                <div>
                  <span className="text-silver font-medium">Response SLA:</span> Within 1 business day
                </div>
                <div>
                  <span className="text-silver font-medium">Ownership:</span> 100% Client IP
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl glass-panel p-6 space-y-4">
              {service.showPricing ? (
                <div className="border-b border-white/[0.08] pb-4">
                  <p className="text-xs uppercase tracking-wider text-steel">Indicative investment</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-gold">{priceDisplay}</p>
                  {service.pricingNote && <p className="mt-1 text-xs text-steel">{service.pricingNote}</p>}
                </div>
              ) : (
                <div className="border-b border-white/[0.08] pb-4">
                  <p className="text-xs uppercase tracking-wider text-steel">Engagement model</p>
                  <p className="mt-1 font-display text-xl font-semibold text-silver">Custom Scoped Proposal</p>
                  <p className="mt-1 text-xs text-steel">Fixed milestones &amp; transparent deliverables.</p>
                </div>
              )}
              <a
                href={service.showInquiryForm ? "#inquiry" : service.ctaHref || `/contact?service=${service.slug}#inquiry`}
                className="block w-full text-center rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-obsidian hover:opacity-90 transition"
              >
                {service.ctaLabel || "Start a project"}
              </a>
              <p className="text-[11px] text-steel text-center">
                Clear scope, milestones &amp; timeline confirmed before work begins.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 — In-Depth Overview & Core Deliverables */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-6">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Overview</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
            How we approach {service.name}
          </h2>
          {service.coverImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={service.coverImage}
              alt={service.name}
              fetchPriority="high"
              decoding="async"
              className="w-full max-h-[420px] object-cover rounded-2xl border border-white/10"
            />
          )}
          <div
            className="prose-obsidian"
            dangerouslySetInnerHTML={{ __html: sanitizeRichText(service.content) }}
          />
        </div>

        <aside className="lg:col-span-4 space-y-6">
          {features.length > 0 && (
            <div className="rounded-2xl glass-panel p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold text-silver">Core deliverables</h3>
              <ul className="space-y-3 text-sm text-silver/85">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </section>

      {/* Section 3 — Key Challenges We Solve */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Problems Solved</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
              Challenges our {service.name} removes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {blueprint.challenges.map((c, idx) => (
              <div key={c.title} className="rounded-2xl glass-panel p-6 space-y-2">
                <span className="text-xs font-mono text-gold">0{idx + 1}</span>
                <h3 className="font-display text-lg font-semibold text-silver">{c.title}</h3>
                <p className="text-sm text-steel leading-relaxed">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 — Capabilities & What's Included */}
      <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Capabilities</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
            What&apos;s engineered into every engagement
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {blueprint.capabilities.map((cap) => (
            <div key={cap.title} className="rounded-2xl glass-panel p-6 space-y-2">
              <h3 className="font-display text-base font-semibold text-silver">{cap.title}</h3>
              <p className="text-sm text-steel leading-relaxed">{cap.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5 — Our 4-Stage Delivery Process */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Process</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
              From brief to production in four clear stages
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {blueprint.process.map((p) => (
              <div key={p.step} className="border-t border-gold/35 pt-5 space-y-2">
                <span className="text-xs font-mono text-gold">{p.step}</span>
                <h3 className="font-display text-lg font-semibold text-silver">{p.title}</h3>
                <p className="text-sm text-steel leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 — Technology Stack & Ecosystem */}
      <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-20 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Stack &amp; Tooling</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
            Technologies we work with for {service.name}
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          {blueprint.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-xl glass-panel px-4 py-2.5 text-sm font-medium text-silver border border-white/10"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* Section 7 — Who This Service Is Built For */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Ideal Fit</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
              Who benefits most from {service.name}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blueprint.audiences.map((a) => (
              <div key={a.title} className="rounded-2xl glass-panel p-6 space-y-2">
                <h3 className="font-display text-lg font-semibold text-silver">{a.title}</h3>
                <p className="text-sm text-steel leading-relaxed">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8 — Engineering, Security & Quality Standards */}
      <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Quality Standards</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
            Built for speed, security &amp; long-term maintainability
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {blueprint.standards.map((st) => (
            <div key={st.title} className="rounded-2xl glass-panel p-6 space-y-2 border-t-2 border-t-gold/50">
              <h3 className="font-display text-base font-semibold text-silver">{st.title}</h3>
              <p className="text-sm text-steel leading-relaxed">{st.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 9 — Service-Specific FAQs & Related Services */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-14">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-gold">FAQ</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-silver">
                Questions about {service.name}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {blueprint.faqs.map((faq) => (
                <div key={faq.q} className="rounded-2xl glass-panel p-6 space-y-2">
                  <h3 className="font-display text-base font-semibold text-silver">{faq.q}</h3>
                  <p className="text-sm text-steel leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          {related.length > 0 && (
            <div className="pt-8 border-t border-white/[0.07] space-y-6">
              <h2 className="font-display text-xl font-semibold text-silver">Related services</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/services/${r.slug}`}
                    className="group rounded-2xl glass-panel glass-panel-hover p-5 space-y-2"
                  >
                    <p className="font-display text-base font-semibold text-silver group-hover:text-gold transition-colors">
                      {r.name}
                    </p>
                    <p className="text-xs text-steel line-clamp-2">{r.summary}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 10 — Pre-Selected Project Inquiry Form */}
      {service.showInquiryForm && <CtaSection defaultServiceSlug={service.slug} />}
    </>
  );
}
