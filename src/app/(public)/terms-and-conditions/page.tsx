import type { Metadata } from "next";
import { siteUrl } from "@/lib/hosts";
import LegalPageView from "@/components/public/LegalPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Terms & Conditions",
  alternates: { canonical: siteUrl("/terms-and-conditions") },
};

export default function TermsPage() {
  return <LegalPageView slug="terms-and-conditions" fallbackTitle="Terms & Conditions" />;
}
