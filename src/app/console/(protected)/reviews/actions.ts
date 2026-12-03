"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { initialsOf } from "@/lib/utils";

const reviewSchema = z.object({
  id: z.string().optional(),
  clientName: z.string().trim().min(2).max(120),
  initials: z.string().trim().max(4).optional(),
  company: z.string().trim().max(160).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  rating: z.number().int().min(1).max(5).default(5),
  body: z.string().trim().min(5).max(2000),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("APPROVED"),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isSample: z.boolean().default(false),
  permissionConfirmed: z.boolean().default(false),
});

export async function saveReviewAction(input: z.infer<typeof reviewSchema>) {
  await requireAdmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review." };
  const d = parsed.data;
  const data = {
    clientName: d.clientName,
    initials: (d.initials?.trim() || initialsOf(d.clientName)).toUpperCase().slice(0, 4),
    company: d.company || null,
    role: d.role || null,
    country: d.country || null,
    rating: d.rating,
    body: d.body,
    status: d.status,
    isPublished: d.isPublished,
    isFeatured: d.isFeatured,
    isSample: d.isSample,
    permissionConfirmed: d.permissionConfirmed,
  };
  if (d.id) await db.review.update({ where: { id: d.id }, data });
  else await db.review.create({ data });

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidateTag(CACHE_TAGS.reviews);
  revalidatePath("/console/reviews");
  return { ok: true };
}

export async function deleteReviewAction(id: string) {
  await requireAdmin();
  await db.review.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/reviews");
  revalidateTag(CACHE_TAGS.reviews);
  revalidatePath("/console/reviews");
}
