import type { Metadata } from "next";
import { buildLegalMetadata } from "@/lib/seo";
import LegalPageView from "@/components/public/LegalPageView";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "terms-and-conditions",
    "Terms & Conditions",
    "Terms governing the use of the Hammad Saif Corp. website and project inquiries.",
  );
}

export default function TermsPage() {
  return <LegalPageView slug="terms-and-conditions" fallbackTitle="Terms & Conditions" />;
}
