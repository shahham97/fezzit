import "server-only";
import type { Metadata } from "next";
import { getCachedLegalPage } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { getSettings } from "@/lib/settings";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Strips a trailing brand suffix (e.g. " | Hammad Saif Corp.") so Next.js
 * `title.template` never produces double-branded titles.
 */
export function stripBrandSuffix(title: string, brandName: string): string {
  const trimmed = title.trim();
  const brand = brandName.trim();
  if (!trimmed || !brand) return trimmed;
  const pattern = new RegExp(`\\s*[|–—-]\\s*${escapeRegExp(brand)}\\s*$`, "i");
  const stripped = trimmed.replace(pattern, "").trim();
  return stripped || trimmed;
}

/**
 * Resolves a path or URL to an absolute URL using `siteUrl()`, or returns
 * undefined when empty.
 */
export function absoluteUrl(urlOrPath: string | null | undefined): string | undefined {
  const value = urlOrPath?.trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return siteUrl(value.startsWith("/") ? value : `/${value}`);
}

export type BuildPageMetadataOptions = {
  title: string;
  description?: string;
  path: string;
  canonicalUrl?: string | null;
  image?: string | null;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  noindex?: boolean;
  nofollow?: boolean;
};

export async function buildPageMetadata(opts: BuildPageMetadataOptions): Promise<Metadata> {
  const [seo, general] = await Promise.all([getSettings("seo"), getSettings("general")]);

  let cleanTitle = stripBrandSuffix(opts.title, general.legalName);
  if (general.companyName && general.companyName !== general.legalName) {
    cleanTitle = stripBrandSuffix(cleanTitle, general.companyName);
  }

  const desc = opts.description?.trim() || seo.defaultDescription;
  const canonical = opts.canonicalUrl?.trim() || opts.path;
  const ogTitle = `${cleanTitle} | ${general.legalName}`;
  const explicitImage = opts.image?.trim() || seo.ogImage?.trim() || undefined;
  const ogImages = explicitImage
    ? [{ url: explicitImage, alt: ogTitle }]
    : [{ url: "/opengraph-image", width: 1200, height: 630, alt: ogTitle }];
  const twitterImages = explicitImage ? [explicitImage] : ["/twitter-image"];
  const type = opts.type ?? "website";

  return {
    title: cleanTitle,
    description: desc,
    alternates: { canonical },
    ...(opts.noindex ? { robots: { index: false, follow: !opts.nofollow } } : {}),
    openGraph: {
      type,
      locale: "en_US",
      siteName: general.legalName,
      title: ogTitle,
      description: desc,
      url: siteUrl(opts.path),
      ...(type === "article" && opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
      ...(type === "article" && opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
      ...(type === "article" && opts.authors?.length ? { authors: opts.authors } : {}),
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: desc,
      ...(seo.twitterHandle ? { creator: seo.twitterHandle } : {}),
      images: twitterImages,
    },
  };
}

export async function buildLegalMetadata(
  slug: string,
  fallbackTitle: string,
  fallbackDescription: string,
): Promise<Metadata> {
  const page = await getCachedLegalPage(slug);
  return buildPageMetadata({
    title: page?.metaTitle || page?.title || fallbackTitle,
    description: page?.metaDescription || fallbackDescription,
    path: `/${slug}`,
    noindex: Boolean(page?.noindex),
  });
}
