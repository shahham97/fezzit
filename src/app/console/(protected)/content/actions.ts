"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { sanitizeRichText } from "@/lib/sanitize";
import { saveSettings } from "@/lib/settings";
import type { Settings, SettingsKey } from "@/lib/settings-schema";

export async function saveSettingsSectionAction<K extends SettingsKey>(key: K, value: Settings<K>) {
  await requireAdmin();
  try {
    await saveSettings(key, value);
    revalidatePath("/", "layout");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid settings." };
  }
}

export async function saveNavItemAction(input: { id?: string; label: string; href: string; isVisible: boolean }) {
  await requireAdmin();
  if (!input.label.trim() || !input.href.trim()) return;
  if (input.id) {
    await db.navigationItem.update({
      where: { id: input.id },
      data: { label: input.label.trim(), href: input.href.trim(), isVisible: input.isVisible },
    });
  } else {
    const max = await db.navigationItem.aggregate({ _max: { order: true } });
    await db.navigationItem.create({
      data: { label: input.label.trim(), href: input.href.trim(), isVisible: input.isVisible, order: (max._max.order ?? 0) + 1 },
    });
  }
  revalidatePath("/", "layout");
  revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
}

export async function deleteNavItemAction(id: string) {
  await requireAdmin();
  await db.navigationItem.delete({ where: { id } });
  revalidatePath("/", "layout");
  revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
}

export async function saveFooterLinkAction(input: { group: string; label: string; href: string }) {
  await requireAdmin();
  if (!input.group.trim() || !input.label.trim() || !input.href.trim()) return;
  const max = await db.footerLink.aggregate({ where: { group: input.group.trim() }, _max: { order: true } });
  await db.footerLink.create({
    data: { group: input.group.trim(), label: input.label.trim(), href: input.href.trim(), order: (max._max.order ?? 0) + 1 },
  });
  revalidatePath("/", "layout");
  revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
}

export async function deleteFooterLinkAction(id: string) {
  await requireAdmin();
  await db.footerLink.delete({ where: { id } });
  revalidatePath("/", "layout");
  revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
}

export async function saveLegalPageAction(slug: string, title: string, content: string) {
  await requireAdmin();
  await db.page.upsert({
    where: { slug },
    create: { slug, title: title.trim(), content: sanitizeRichText(content) },
    update: { title: title.trim(), content: sanitizeRichText(content) },
  });
  revalidatePath(`/${slug}`);
  revalidateTag(CACHE_TAGS.nav);
  revalidateTag(CACHE_TAGS.pages);
  revalidatePath("/console/content");
  return { ok: true };
}
