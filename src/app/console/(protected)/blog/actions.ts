"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { readingMinutes, sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(220).optional(),
  excerpt: z.string().trim().max(600).optional().default(""),
  content: z.string().default(""),
  featuredImage: z.string().trim().max(1024).optional().default(""),
  featuredImageAlt: z.string().trim().max(255).optional().default(""),
  ogImage: z.string().trim().max(1024).optional().default(""),
  authorName: z.string().trim().min(1).max(120).default("Hammad Saif"),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("DRAFT"),
  publishedAt: z.string().optional().default(""),
  canonicalUrl: z.string().trim().max(512).optional().default(""),
  metaTitle: z.string().trim().max(180).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  noindex: z.boolean().default(false),
  categoryId: z.string().optional().default(""),
  tagsText: z.string().optional().default(""),
});

export async function saveBlogPostAction(input: z.infer<typeof postSchema>) {
  await requireAdmin();
  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid post data." };
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return { ok: false, error: "Could not generate a valid slug." };

  const cleanHtml = sanitizeRichText(d.content);
  const mins = readingMinutes(cleanHtml);
  const tagNames = Array.from(
    new Set(
      d.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );

  const tagRecords = await Promise.all(
    tagNames.map((name) =>
      db.blogTag.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name) },
        update: {},
      }),
    ),
  );

  const publishedAt =
    d.publishedAt
      ? new Date(d.publishedAt)
      : d.status === "PUBLISHED"
        ? new Date()
        : null;

  const data = {
    title: d.title,
    slug,
    excerpt: d.excerpt || null,
    content: cleanHtml,
    featuredImage: d.featuredImage || null,
    featuredImageAlt: d.featuredImageAlt || null,
    ogImage: d.ogImage || null,
    authorName: d.authorName,
    status: d.status,
    publishedAt,
    canonicalUrl: d.canonicalUrl || null,
    metaTitle: d.metaTitle || null,
    metaDescription: d.metaDescription || null,
    noindex: d.noindex,
    readingMinutes: mins,
    categoryId: d.categoryId || null,
  };

  try {
    if (d.id) {
      await db.blogPost.update({
        where: { id: d.id },
        data: { ...data, tags: { set: tagRecords.map((t) => ({ id: t.id })) } },
      });
    } else {
      await db.blogPost.create({
        data: { ...data, tags: { connect: tagRecords.map((t) => ({ id: t.id })) } },
      });
    }
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${slug}`);
    revalidateTag(CACHE_TAGS.blog);
  revalidatePath("/console/blog");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not save blog post." };
  }
}

export async function deleteBlogPostAction(id: string) {
  await requireAdmin();
  await db.blogPost.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT" } });
  revalidatePath("/blog");
  revalidateTag(CACHE_TAGS.blog);
  revalidatePath("/console/blog");
}

export async function createBlogCategoryAction(name: string) {
  await requireAdmin();
  const clean = name.trim();
  if (clean.length < 2) return;
  await db.blogCategory.upsert({
    where: { slug: slugify(clean) },
    create: { name: clean, slug: slugify(clean) },
    update: {},
  });
  revalidatePath("/blog");
  revalidateTag(CACHE_TAGS.blog);
  revalidatePath("/console/blog");
}
