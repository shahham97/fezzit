import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/hosts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [services, posts, legalPages, latestProject] = await Promise.all([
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
      where: { noindex: false },
      select: { slug: true, updatedAt: true },
    }),
    db.project.findFirst({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  const latestServiceDate = services.reduce(
    (max, s) => (s.updatedAt > max ? s.updatedAt : max),
    new Date("2025-01-01T00:00:00Z"),
  );
  const latestPostDate = posts.reduce(
    (max, p) => (p.updatedAt > max ? p.updatedAt : max),
    new Date("2025-01-01T00:00:00Z"),
  );
  const legalMap = new Map(legalPages.map((p) => [p.slug, p.updatedAt]));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: siteUrl("/services"), lastModified: latestServiceDate, changeFrequency: "weekly", priority: 0.95 },
    { url: siteUrl("/projects"), lastModified: latestProject?.updatedAt ?? now, changeFrequency: "weekly", priority: 0.9 },
    { url: siteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/blog"), lastModified: latestPostDate, changeFrequency: "weekly", priority: 0.85 },
    { url: siteUrl("/reviews"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: siteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: siteUrl("/privacy-policy"), lastModified: legalMap.get("privacy-policy") ?? now, changeFrequency: "yearly", priority: 0.3 },
    { url: siteUrl("/terms-and-conditions"), lastModified: legalMap.get("terms-and-conditions") ?? now, changeFrequency: "yearly", priority: 0.3 },
    { url: siteUrl("/cookie-policy"), lastModified: legalMap.get("cookie-policy") ?? now, changeFrequency: "yearly", priority: 0.3 },
  ];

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

  return [...staticRoutes, ...serviceRoutes, ...postRoutes];
}
