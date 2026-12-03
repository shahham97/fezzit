import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/hosts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: siteUrl("/services"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: siteUrl("/projects"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: siteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: siteUrl("/blog"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: siteUrl("/reviews"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: siteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/privacy-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: siteUrl("/terms-and-conditions"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: siteUrl("/cookie-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [services, posts] = await Promise.all([
    db.service.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      select: { slug: true, updatedAt: true },
    }),
    db.blogPost.findMany({
      where: { status: "PUBLISHED", deletedAt: null, noindex: false, OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
      select: { slug: true, updatedAt: true },
    }),
  ]);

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
    priority: 0.7,
  }));

  return [...staticRoutes, ...serviceRoutes, ...postRoutes];
}
