import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export const CACHE_TAGS = {
  settings: "settings",
  nav: "nav",
  services: "services",
  projects: "projects",
  tech: "tech",
  blog: "blog",
  reviews: "reviews",
  pages: "pages",
} as const;

export const getCachedSettingsRows = unstable_cache(
  async () => {
    const rows = await db.siteSetting.findMany();
    return rows.map((r) => [r.key, r.value] as const);
  },
  ["site-settings"],
  { revalidate: 120, tags: [CACHE_TAGS.settings] },
);

export const getCachedNavAndFooter = unstable_cache(
  async () => {
    const [navItems, footerLinks] = await Promise.all([
      db.navigationItem.findMany({ where: { isVisible: true }, orderBy: { order: "asc" } }),
      db.footerLink.findMany({ where: { isVisible: true }, orderBy: [{ group: "asc" }, { order: "asc" }] }),
    ]);
    return { navItems, footerLinks };
  },
  ["nav-and-footer"],
  { revalidate: 120, tags: [CACHE_TAGS.nav] },
);

export const getCachedServiceOptions = unstable_cache(
  async () => {
    return db.service.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    });
  },
  ["published-service-options"],
  { revalidate: 60, tags: [CACHE_TAGS.services] },
);

export const getCachedHomeData = unstable_cache(
  async (showSamples: boolean) => {
    const now = new Date();
    const [techCategories, featuredServices, totalServices, projects, reviews, posts] = await Promise.all([
      db.technologyCategory.findMany({
        orderBy: { order: "asc" },
        include: { technologies: { where: { isVisible: true }, orderBy: { order: "asc" } } },
      }),
      db.service.findMany({
        where: { status: "PUBLISHED", deletedAt: null },
        orderBy: [{ isFeatured: "desc" }, { order: "asc" }],
        take: 8,
        select: {
          id: true,
          name: true,
          slug: true,
          summary: true,
          icon: true,
          category: { select: { name: true } },
        },
      }),
      db.service.count({ where: { status: "PUBLISHED", deletedAt: null } }),
      db.project.findMany({
        where: { status: "PUBLISHED", deletedAt: null },
        orderBy: [{ isFeatured: "desc" }, { order: "asc" }],
        take: 6,
      }),
      db.review.findMany({
        where: {
          status: "APPROVED",
          isPublished: true,
          ...(showSamples ? {} : { isSample: false }),
        },
        orderBy: [{ isFeatured: "desc" }, { order: "asc" }],
        take: 3,
      }),
      db.blogPost.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
        },
        orderBy: { publishedAt: "desc" },
        take: 3,
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          authorName: true,
          readingMinutes: true,
          publishedAt: true,
          createdAt: true,
          category: { select: { name: true } },
        },
      }),
    ]);
    return { techCategories, featuredServices, totalServices, projects, reviews, posts };
  },
  ["home-data"],
  { revalidate: 60, tags: [CACHE_TAGS.tech, CACHE_TAGS.services, CACHE_TAGS.projects, CACHE_TAGS.reviews, CACHE_TAGS.blog] },
);

export const getCachedServicesCatalogue = unstable_cache(
  async () => {
    const [categories, uncategorized] = await Promise.all([
      db.serviceCategory.findMany({
        orderBy: { order: "asc" },
        include: {
          services: {
            where: { status: "PUBLISHED", deletedAt: null },
            orderBy: { order: "asc" },
            select: {
              id: true,
              name: true,
              slug: true,
              summary: true,
              icon: true,
              showPricing: true,
              pricingType: true,
              priceFrom: true,
              priceTo: true,
              currency: true,
            },
          },
        },
      }),
      db.service.findMany({
        where: { status: "PUBLISHED", deletedAt: null, categoryId: null },
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          summary: true,
          icon: true,
          showPricing: true,
          pricingType: true,
          priceFrom: true,
          priceTo: true,
          currency: true,
        },
      }),
    ]);

    return {
      categories: categories.map((c) => ({
        ...c,
        services: c.services.map((s) => ({
          ...s,
          priceFrom: s.priceFrom ? Number(s.priceFrom) : null,
          priceTo: s.priceTo ? Number(s.priceTo) : null,
        })),
      })),
      uncategorized: uncategorized.map((s) => ({
        ...s,
        priceFrom: s.priceFrom ? Number(s.priceFrom) : null,
        priceTo: s.priceTo ? Number(s.priceTo) : null,
      })),
    };
  },
  ["services-catalogue"],
  { revalidate: 60, tags: [CACHE_TAGS.services] },
);

export const getCachedServiceBySlug = unstable_cache(
  async (slug: string) => {
    const service = await db.service.findFirst({
      where: { slug, status: "PUBLISHED", deletedAt: null },
      include: { category: true },
    });
    if (!service) return null;
    const related = await db.service.findMany({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        id: { not: service.id },
        ...(service.categoryId ? { categoryId: service.categoryId } : {}),
      },
      orderBy: { order: "asc" },
      take: 3,
      select: { id: true, name: true, slug: true, summary: true },
    });
    return {
      service: {
        ...service,
        priceFrom: service.priceFrom ? Number(service.priceFrom) : null,
        priceTo: service.priceTo ? Number(service.priceTo) : null,
      },
      related,
    };
  },
  ["service-by-slug"],
  { revalidate: 60, tags: [CACHE_TAGS.services] },
);

export const getCachedProjects = unstable_cache(
  async () => {
    return db.project.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { createdAt: "desc" }],
    });
  },
  ["published-projects"],
  { revalidate: 60, tags: [CACHE_TAGS.projects] },
);

export const getCachedReviews = unstable_cache(
  async (showSamples: boolean) => {
    return db.review.findMany({
      where: {
        status: "APPROVED",
        isPublished: true,
        ...(showSamples ? {} : { isSample: false }),
      },
      orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { createdAt: "desc" }],
    });
  },
  ["published-reviews"],
  { revalidate: 60, tags: [CACHE_TAGS.reviews] },
);

export const getCachedBlogList = unstable_cache(
  async (category?: string) => {
    const now = new Date();
    const [categories, posts] = await Promise.all([
      db.blogCategory.findMany({ orderBy: { name: "asc" } }),
      db.blogPost.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
          ...(category ? { category: { slug: category } } : {}),
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        include: { category: true, tags: true },
      }),
    ]);
    return { categories, posts };
  },
  ["blog-list"],
  { revalidate: 60, tags: [CACHE_TAGS.blog] },
);

export const getCachedBlogPost = unstable_cache(
  async (slug: string) => {
    const now = new Date();
    const post = await db.blogPost.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
        deletedAt: null,
        OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
      },
      include: { category: true, tags: true },
    });
    if (!post) return null;
    const related = await db.blogPost.findMany({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        id: { not: post.id },
        OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: { id: true, title: true, slug: true, excerpt: true, readingMinutes: true },
    });
    return { post, related };
  },
  ["blog-post"],
  { revalidate: 60, tags: [CACHE_TAGS.blog] },
);

export const getCachedLegalPage = unstable_cache(
  async (slug: string) => {
    return db.page.findUnique({ where: { slug } });
  },
  ["legal-page"],
  { revalidate: 300, tags: [CACHE_TAGS.pages] },
);
