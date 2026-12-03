import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedServiceBySlug } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { sanitizeRichText } from "@/lib/sanitize";
import { formatMoney } from "@/lib/utils";
import ServiceIcon from "@/components/public/ServiceIcon";
import CtaSection from "@/components/public/CtaSection";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCachedServiceBySlug(slug);
  if (!data) return { title: "Service not found" };
  const { service } = data;
  return {
    title: service.seoTitle || service.name,
    description: service.metaDescription || service.summary,
    alternates: { canonical: siteUrl(`/services/${service.slug}`) },
    openGraph: {
      title: service.seoTitle || service.name,
      description: service.metaDescription || service.summary,
      url: siteUrl(`/services/${service.slug}`),
      ...(service.coverImage ? { images: [{ url: service.coverImage }] } : {}),
    },
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCachedServiceBySlug(slug);
  if (!data) notFound();
  const { service, related } = data;

  const features = Array.isArray(service.features)
    ? service.features.filter((f): f is string => typeof f === "string")
    : [];

  const from = service.priceFrom ? Number(service.priceFrom) : null;
  const to = service.priceTo ? Number(service.priceTo) : null;
  let priceDisplay = "Request a Quote";
  if (service.pricingType === "STARTING" && from) priceDisplay = `Starting from ${formatMoney(from, service.currency)}`;
  else if (service.pricingType === "FIXED" && from) priceDisplay = formatMoney(from, service.currency);
  else if (service.pricingType === "RANGE" && from && to)
    priceDisplay = `${formatMoney(from, service.currency)} – ${formatMoney(to, service.currency)}`;

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.summary,
    provider: { "@type": "Organization", name: "Fezzit Technologies", url: siteUrl() },
    areaServed: ["Australia", "Europe"],
    url: siteUrl(`/services/${service.slug}`),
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <section className="border-b border-white/[0.07] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-6">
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
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-silver">
                {service.name}
              </h1>
              <p className="text-base sm:text-lg text-steel leading-relaxed">{service.summary}</p>
            </div>

            <div className="lg:col-span-4 rounded-2xl glass-panel p-6 space-y-4">
              {service.showPricing && (
                <div className="border-b border-white/[0.08] pb-4">
                  <p className="text-xs uppercase tracking-wider text-steel">Indicative investment</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-gold">{priceDisplay}</p>
                  {service.pricingNote && <p className="mt-1 text-xs text-steel">{service.pricingNote}</p>}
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

      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-8">
          {service.coverImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={service.coverImage}
              alt={service.name}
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
              <h2 className="font-display text-lg font-semibold text-silver">What&apos;s included</h2>
              <ul className="space-y-3 text-sm text-silver/85">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {related.length > 0 && (
            <div className="rounded-2xl glass-panel p-6 space-y-4">
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-gold">Related services</h2>
              <div className="space-y-3">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/services/${r.slug}`}
                    className="block rounded-lg border border-white/[0.06] p-3.5 hover:border-gold/40 transition"
                  >
                    <p className="text-sm font-medium text-silver">{r.name}</p>
                    <p className="mt-1 text-xs text-steel line-clamp-2">{r.summary}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>

      {service.showInquiryForm && <CtaSection defaultServiceSlug={service.slug} />}
    </>
  );
}
