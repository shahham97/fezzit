import type { Metadata } from "next";
import { siteUrl } from "@/lib/hosts";
import LegalPageView from "@/components/public/LegalPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Cookie Policy",
  alternates: { canonical: siteUrl("/cookie-policy") },
};

export default function CookiePolicyPage() {
  return <LegalPageView slug="cookie-policy" fallbackTitle="Cookie Policy" />;
}
