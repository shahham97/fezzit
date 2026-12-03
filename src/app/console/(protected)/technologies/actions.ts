"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function addTechCategoryAction(name: string, description: string) {
  await requireAdmin();
  const clean = name.trim();
  if (clean.length < 2) return;
  const max = await db.technologyCategory.aggregate({ _max: { order: true } });
  await db.technologyCategory.create({
    data: { name: clean, slug: slugify(clean), description: description.trim() || null, order: (max._max.order ?? 0) + 1 },
  });
  revalidatePath("/");
  revalidateTag(CACHE_TAGS.tech);
  revalidatePath("/console/technologies");
}

export async function saveTechnologyAction(input: {
  id?: string;
  name: string;
  description: string;
  categoryId: string;
  isVisible: boolean;
}) {
  await requireAdmin();
  if (!input.name.trim() || !input.categoryId) return;
  if (input.id) {
    await db.technology.update({
      where: { id: input.id },
      data: { name: input.name.trim(), description: input.description.trim() || null, categoryId: input.categoryId, isVisible: input.isVisible },
    });
  } else {
    const max = await db.technology.aggregate({ where: { categoryId: input.categoryId }, _max: { order: true } });
    await db.technology.create({
      data: {
        name: input.name.trim(),
        description: input.description.trim() || null,
        categoryId: input.categoryId,
        isVisible: input.isVisible,
        order: (max._max.order ?? 0) + 1,
      },
    });
  }
  revalidatePath("/");
  revalidateTag(CACHE_TAGS.tech);
  revalidatePath("/console/technologies");
}

export async function deleteTechnologyAction(id: string) {
  await requireAdmin();
  await db.technology.delete({ where: { id } });
  revalidatePath("/");
  revalidateTag(CACHE_TAGS.tech);
  revalidatePath("/console/technologies");
}
