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
  const gscToken = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: seo.defaultTitle,
      template: seo.titleTemplate || `%s | ${general.legalName}`,
    },
    description: seo.defaultDescription,
    applicationName: general.legalName,
    authors: [{ name: "Hammad Saif", url: siteUrl("/about") }],
    creator: general.legalName,
    publisher: general.legalName,
    category: "technology",
    keywords: [
      "web development agency",
      "custom web applications",
      "Next.js development",
      "Shopify development",
      "WordPress development",
      "technical SEO agency",
      "workflow automation",
      "GoHighLevel development",
      "n8n automation",
      "digital agency Australia",
      "digital agency Europe",
      "Hammad Saif Corp.",
    ],
    alternates: { canonical: "/" },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
        { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    robots: seo.allowIndexing
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : { index: false, follow: false },
    ...(gscToken ? { verification: { google: gscToken } } : {}),
    openGraph: {
      type: "website",
      locale: "en_US",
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
      ...(seo.ogImage ? { images: [seo.ogImage] } : {}),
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
