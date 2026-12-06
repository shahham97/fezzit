import { Suspense } from "react";
import { getCachedNavAndFooter } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { getSettings } from "@/lib/settings";
import SiteHeader from "@/components/public/SiteHeader";
import SiteFooter from "@/components/public/SiteFooter";
import WhatsAppButton from "@/components/public/WhatsAppButton";
import AnalyticsAndConsent from "@/components/public/AnalyticsAndConsent";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [general, analytics, { navItems, footerLinks }] = await Promise.all([
    getSettings("general"),
    getSettings("analytics"),
    getCachedNavAndFooter(),
  ]);

  const orgSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": `${siteUrl()}/#organization`,
        name: general.legalName,
        url: siteUrl(),
        logo: {
          "@type": "ImageObject",
          url: siteUrl("/brand/hs-logo-512.png"),
          width: 512,
          height: 512,
        },
        image: siteUrl("/brand/hs-logo-512.png"),
        email: general.email,
        telephone: general.phoneDisplay,
        foundingDate: general.foundedYear,
        founder: {
          "@type": "Person",
          name: "Hammad Saif",
          jobTitle: "CEO & Software Developer",
        },
        description: general.description,
        areaServed: [
          { "@type": "Country", name: "Australia" },
          { "@type": "Country", name: "United Kingdom" },
          { "@type": "Country", name: "Germany" },
          { "@type": "Country", name: "Netherlands" },
          { "@type": "Place", name: "Europe" },
          { "@type": "Place", name: "Worldwide" },
        ],
        knowsAbout: [
          "Web Development",
          "Custom Web Applications",
          "WordPress Development",
          "Shopify Development",
          "Webflow Development",
          "Technical SEO",
          "Local SEO",
          "GoHighLevel Development",
          "Workflow Automation",
          "n8n Automation",
          "API Integrations",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          email: general.email,
          availableLanguage: ["English"],
        },
        sameAs: Object.values(general.social).filter(Boolean),
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#website`,
        url: siteUrl(),
        name: general.legalName,
        publisher: { "@id": `${siteUrl()}/#organization` },
        inLanguage: "en",
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />
      <SiteHeader items={navItems} companyName={general.legalName} />
      <main className="flex-1">{children}</main>
      <SiteFooter general={general} links={footerLinks} />
      <WhatsAppButton number={general.whatsappNumber} />
      <Suspense fallback={null}>
        <AnalyticsAndConsent enabled={analytics.enabled} requireConsent={analytics.requireConsent} />
      </Suspense>
    </>
  );
}
