"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(180).optional(),
  summary: z.string().trim().min(5).max(1000),
  content: z.string().default(""),
  icon: z.string().trim().max(64).default("app"),
  coverImage: z.string().trim().max(512).optional().nullable(),
  featuresText: z.string().default(""),
  pricingType: z.enum(["QUOTE", "STARTING", "FIXED", "RANGE"]).default("QUOTE"),
  priceFrom: z.string().optional(),
  priceTo: z.string().optional(),
  currency: z.string().trim().length(3).default("USD"),
  pricingNote: z.string().trim().max(255).optional().nullable(),
  showPricing: z.boolean().default(false),
  seoTitle: z.string().trim().max(180).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  isFeatured: z.boolean().default(false),
  showInquiryForm: z.boolean().default(true),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaHref: z.string().trim().max(255).optional().nullable(),
  categoryId: z.string().optional().nullable(),
});

export async function saveServiceAction(input: z.infer<typeof serviceSchema>) {
  await requireAdmin();
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid service data." };
  const d = parsed.data;
  const slug = slugify(d.slug || d.name);
  if (!slug) return { ok: false, error: "Could not generate a valid slug." };

  const features = d.featuresText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const priceFrom = d.priceFrom && !Number.isNaN(Number(d.priceFrom)) ? Number(d.priceFrom) : null;
  const priceTo = d.priceTo && !Number.isNaN(Number(d.priceTo)) ? Number(d.priceTo) : null;

  const data = {
    name: d.name,
    slug,
    summary: d.summary,
    content: sanitizeRichText(d.content),
    icon: d.icon || "app",
    coverImage: d.coverImage || null,
    features,
    pricingType: d.pricingType,
    priceFrom,
    priceTo,
    currency: d.currency.toUpperCase(),
    pricingNote: d.pricingNote || null,
    showPricing: d.showPricing,
    seoTitle: d.seoTitle || null,
    metaDescription: d.metaDescription || null,
    status: d.status,
    isFeatured: d.isFeatured,
    showInquiryForm: d.showInquiryForm,
    ctaLabel: d.ctaLabel || null,
    ctaHref: d.ctaHref || null,
    categoryId: d.categoryId || null,
  };

  try {
    if (d.id) {
      await db.service.update({ where: { id: d.id }, data });
    } else {
      const maxOrder = await db.service.aggregate({ _max: { order: true } });
      await db.service.create({ data: { ...data, order: (maxOrder._max.order ?? 0) + 1 } });
    }
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${slug}`);
    revalidateTag(CACHE_TAGS.services);
    revalidateTag(CACHE_TAGS.services);
  revalidatePath("/console/services");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not save service." };
  }
}

export async function toggleServiceStatusAction(id: string, status: "PUBLISHED" | "DRAFT") {
  await requireAdmin();
  await db.service.update({ where: { id }, data: { status } });
  revalidatePath("/");
  revalidatePath("/services");
  revalidateTag(CACHE_TAGS.services);
  revalidatePath("/console/services");
}

export async function deleteServiceAction(id: string) {
  await requireAdmin();
  await db.service.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT" } });
  revalidatePath("/");
  revalidatePath("/services");
  revalidateTag(CACHE_TAGS.services);
  revalidatePath("/console/services");
}

export async function moveServiceOrderAction(id: string, direction: "up" | "down") {
  await requireAdmin();
  const all = await db.service.findMany({ where: { deletedAt: null }, orderBy: [{ order: "asc" }, { createdAt: "asc" }], select: { id: true, order: true } });
  const idx = all.findIndex((s) => s.id === id);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx < 0 || swapIdx < 0 || swapIdx >= all.length) return;
  await db.$transaction([
    db.service.update({ where: { id: all[idx].id }, data: { order: swapIdx + 1 } }),
    db.service.update({ where: { id: all[swapIdx].id }, data: { order: idx + 1 } }),
  ]);
  revalidatePath("/");
  revalidatePath("/services");
  revalidateTag(CACHE_TAGS.services);
  revalidatePath("/console/services");
}

export async function createServiceCategoryAction(name: string, description: string) {
  await requireAdmin();
  const clean = name.trim();
  if (clean.length < 2) return { ok: false, error: "Category name too short." };
  const maxOrder = await db.serviceCategory.aggregate({ _max: { order: true } });
  await db.serviceCategory.create({
    data: { name: clean, slug: slugify(clean), description: description.trim() || null, order: (maxOrder._max.order ?? 0) + 1 },
  });
  revalidatePath("/services");
  revalidateTag(CACHE_TAGS.services);
  revalidatePath("/console/services");
  return { ok: true };
}
