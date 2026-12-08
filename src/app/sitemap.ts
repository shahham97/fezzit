import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/hosts";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

function maxDate(...dates: Array<Date | null | undefined>): Date {
  let latest = new Date("2025-01-01T00:00:00Z");
  for (const d of dates) {
    if (d && d > latest) latest = d;
  }
  return latest;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = await getSettings("seo");
  if (!seo.allowIndexing) return [];

  const now = new Date();
  const legalSlugs = ["privacy-policy", "terms-and-conditions", "cookie-policy"];

  const [services, posts, legalPages, latestProject, projectCount, latestReview, reviewCount, latestSetting] =
    await Promise.all([
      db.service.findMany({
        where: { status: "PUBLISHED", deletedAt: null },
        select: { slug: true, updatedAt: true },
        orderBy: { order: "asc" },
      }),
      db.blogPost.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          noindex: false,
          OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
        },
        select: { slug: true, updatedAt: true },
        orderBy: { publishedAt: "desc" },
      }),
      db.page.findMany({
        where: { slug: { in: legalSlugs } },
        select: { slug: true, updatedAt: true, noindex: true },
      }),
      db.project.findFirst({
        where: { status: "PUBLISHED", deletedAt: null },
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true },
      }),
      db.project.count({
        where: { status: "PUBLISHED", deletedAt: null },
      }),
      db.review.findFirst({
        where: { status: "APPROVED", isPublished: true, isSample: false },
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true },
      }),
      db.review.count({
        where: { status: "APPROVED", isPublished: true, isSample: false },
      }),
      db.siteSetting.findFirst({
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true },
      }),
    ]);

  const fallbackDate = latestSetting?.updatedAt ?? new Date("2025-01-01T00:00:00Z");
  const latestServiceDate = services.reduce((max, s) => (s.updatedAt > max ? s.updatedAt : max), fallbackDate);
  const latestPostDate = posts.reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), fallbackDate);
  const homeLastMod = maxDate(fallbackDate, latestServiceDate, latestPostDate, latestProject?.updatedAt);
  const legalMap = new Map(legalPages.map((p) => [p.slug, p]));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl("/"), lastModified: homeLastMod, changeFrequency: "weekly", priority: 1.0 },
    { url: siteUrl("/services"), lastModified: latestServiceDate, changeFrequency: "weekly", priority: 0.95 },
    ...(projectCount > 0
      ? [
          {
            url: siteUrl("/projects"),
            lastModified: latestProject?.updatedAt ?? fallbackDate,
            changeFrequency: "weekly" as const,
            priority: 0.9,
          },
        ]
      : []),
    { url: siteUrl("/about"), lastModified: fallbackDate, changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/blog"), lastModified: latestPostDate, changeFrequency: "weekly", priority: 0.85 },
    ...(reviewCount > 0
      ? [
          {
            url: siteUrl("/reviews"),
            lastModified: latestReview?.updatedAt ?? fallbackDate,
            changeFrequency: "monthly" as const,
            priority: 0.7,
          },
        ]
      : []),
    { url: siteUrl("/contact"), lastModified: fallbackDate, changeFrequency: "monthly", priority: 0.85 },
  ];

  const legalRoutes: MetadataRoute.Sitemap = legalSlugs
    .filter((slug) => !legalMap.get(slug)?.noindex)
    .map((slug) => ({
      url: siteUrl(`/${slug}`),
      lastModified: legalMap.get(slug)?.updatedAt ?? fallbackDate,
      changeFrequency: "yearly",
      priority: 0.3,
    }));

  const serviceRoutes: MetadataRoute.Sitemap = services.map((s) => ({
    url: siteUrl(`/services/${s.slug}`),
    lastModified: s.updatedAt,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: siteUrl(`/blog/${p.slug}`),
    lastModified: p.updatedAt,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...legalRoutes, ...serviceRoutes, ...postRoutes];
}
