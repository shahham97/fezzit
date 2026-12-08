import type { Metadata } from "next";
import { buildLegalMetadata } from "@/lib/seo";
import LegalPageView from "@/components/public/LegalPageView";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "privacy-policy",
    "Privacy Policy",
    "How Hammad Saif Corp. collects, uses, and protects information submitted through our website.",
  );
}

export default function PrivacyPolicyPage() {
  return <LegalPageView slug="privacy-policy" fallbackTitle="Privacy Policy" />;
}
