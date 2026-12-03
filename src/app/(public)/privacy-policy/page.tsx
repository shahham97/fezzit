import type { Metadata } from "next";
import { siteUrl } from "@/lib/hosts";
import LegalPageView from "@/components/public/LegalPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: siteUrl("/privacy-policy") },
};

export default function PrivacyPolicyPage() {
  return <LegalPageView slug="privacy-policy" fallbackTitle="Privacy Policy" />;
}
