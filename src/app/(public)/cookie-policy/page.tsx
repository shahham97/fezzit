import type { Metadata } from "next";
import { buildLegalMetadata } from "@/lib/seo";
import LegalPageView from "@/components/public/LegalPageView";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "cookie-policy",
    "Cookie Policy",
    "Information about the strictly necessary and optional first-party analytics cookies used on Hammad Saif Corp.",
  );
}

export default function CookiePolicyPage() {
  return <LegalPageView slug="cookie-policy" fallbackTitle="Cookie Policy" />;
}
