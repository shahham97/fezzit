"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache";
import { isHexColor } from "@/lib/color";
import { db } from "@/lib/db";
import { importWebsite, normalizeProjectUrl } from "@/lib/importer";
import { SafeFetchError } from "@/lib/importer/safe-fetch";
import { mediaPath } from "@/lib/media";
import { rateLimit } from "@/lib/security";

/** Server-side SSRF-safe website metadata importer — returns preview data and saves draft if requested. */
export async function previewWebsiteImportAction(urlInput: string) {
  const admin = await requireAdmin();
  const limit = await rateLimit({ bucket: "project-import", key: admin.id, limit: 20, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return { ok: false as const, error: "Import rate limit reached. Wait a few minutes.", fallback: { url: urlInput, host: "" } };
  }
  try {
    const res = await importWebsite(urlInput);
    return {
      ok: true as const,
      data: {
        url: res.finalUrl,
        host: res.host,
        title: res.title,
        description: res.description ?? "",
        logoUrl: res.logo?.mediaId ? mediaPath(res.logo.mediaId) : res.logo?.sourceUrl ?? "",
        faviconUrl: res.favicon?.mediaId ? mediaPath(res.favicon.mediaId) : res.favicon?.sourceUrl ?? "",
        ogImageUrl: res.ogImage?.mediaId ? mediaPath(res.ogImage.mediaId) : res.ogImage?.sourceUrl ?? "",
        themePrimary: res.theme.themePrimary,
        themeSecondary: res.theme.themeSecondary,
        themeBackground: res.theme.themeBackground,
        themeForeground: res.theme.themeForeground,
        importStatus: res.status,
        warnings: res.warnings,
        metadata: res.metadata,
        assets: {
          logo: res.logo,
          favicon: res.favicon,
          ogImage: res.ogImage,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof SafeFetchError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Website blocked retrieval. You can enter project details manually below.";
    let fallbackHost = "";
    let fallbackUrl = urlInput.trim();
    try {
      fallbackUrl = normalizeProjectUrl(urlInput);
      fallbackHost = new URL(fallbackUrl).hostname.replace(/^www\./, "");
    } catch {
      /* ignore invalid URL */
    }
    return {
      ok: false as const,
      error: message,
      fallback: { url: fallbackUrl, host: fallbackHost },
    };
  }
}

const projectSchema = z.object({
  id: z.string().optional(),
  url: z.string().url("Please enter a valid https:// URL."),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional().default(""),
  logoUrl: z.string().trim().max(1024).optional().default(""),
  faviconUrl: z.string().trim().max(1024).optional().default(""),
  ogImageUrl: z.string().trim().max(1024).optional().default(""),
  themePrimary: z.string().refine(isHexColor, "Invalid hex color"),
  themeSecondary: z.string().refine(isHexColor, "Invalid hex color"),
  themeBackground: z.string().refine(isHexColor, "Invalid hex color"),
  themeForeground: z.string().refine(isHexColor, "Invalid hex color"),
  importStatus: z.enum(["PENDING", "SUCCESS", "PARTIAL", "FAILED", "MANUAL"]).default("MANUAL"),
  isFeatured: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

export async function saveProjectAction(input: z.infer<typeof projectSchema>) {
  await requireAdmin();
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid project data." };
  const d = parsed.data;
  const host = new URL(d.url).hostname.replace(/^www\./, "");

  const payload = {
    url: d.url,
    host,
    title: d.title,
    description: d.description || null,
    logoUrl: d.logoUrl || null,
    faviconUrl: d.faviconUrl || null,
    ogImageUrl: d.ogImageUrl || null,
    themePrimary: d.themePrimary,
    themeSecondary: d.themeSecondary,
    themeBackground: d.themeBackground,
    themeForeground: d.themeForeground,
    importStatus: d.importStatus,
    lastFetchedAt: new Date(),
    isFeatured: d.isFeatured,
    status: d.status,
  };

  if (d.id) {
    await db.project.update({ where: { id: d.id }, data: payload });
  } else {
    const maxOrder = await db.project.aggregate({ _max: { order: true } });
    await db.project.create({ data: { ...payload, order: (maxOrder._max.order ?? 0) + 1 } });
  }

  revalidatePath("/");
  revalidatePath("/projects");
  revalidateTag(CACHE_TAGS.projects);
  revalidatePath("/console/projects");
  return { ok: true };
}

export async function toggleProjectFieldAction(
  id: string,
  patch: { status?: "DRAFT" | "PUBLISHED"; isFeatured?: boolean },
) {
  await requireAdmin();
  await db.project.update({ where: { id }, data: patch });
  revalidatePath("/");
  revalidatePath("/projects");
  revalidateTag(CACHE_TAGS.projects);
  revalidatePath("/console/projects");
}

export async function deleteProjectAction(id: string) {
  await requireAdmin();
  await db.project.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT" } });
  revalidatePath("/");
  revalidatePath("/projects");
  revalidateTag(CACHE_TAGS.projects);
  revalidatePath("/console/projects");
}

export async function moveProjectOrderAction(id: string, direction: "up" | "down") {
  await requireAdmin();
  const all = await db.project.findMany({
    where: { deletedAt: null },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    select: { id: true },
  });
  const idx = all.findIndex((p) => p.id === id);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx < 0 || swapIdx < 0 || swapIdx >= all.length) return;
  await db.$transaction([
    db.project.update({ where: { id: all[idx].id }, data: { order: swapIdx + 1 } }),
    db.project.update({ where: { id: all[swapIdx].id }, data: { order: idx + 1 } }),
  ]);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidateTag(CACHE_TAGS.projects);
  revalidatePath("/console/projects");
}
