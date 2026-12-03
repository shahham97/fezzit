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
    "@type": "Organization",
    name: general.legalName,
    url: siteUrl(),
    logo: siteUrl("/brand/fezzit-social.svg"),
    email: general.email,
    foundingDate: general.foundedYear,
    description: general.description,
    areaServed: ["AU", "EU"],
    sameAs: Object.values(general.social).filter(Boolean),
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
