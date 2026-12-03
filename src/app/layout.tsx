import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { siteUrl } from "@/lib/hosts";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#090B10",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSettings("seo");
  const general = await getSettings("general");
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: seo.defaultTitle,
      template: seo.titleTemplate || `%s | ${general.legalName}`,
    },
    description: seo.defaultDescription,
    robots: seo.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: general.legalName,
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      url: siteUrl(),
      ...(seo.ogImage ? { images: [{ url: seo.ogImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      ...(seo.twitterHandle ? { creator: seo.twitterHandle } : {}),
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans bg-obsidian text-silver antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
