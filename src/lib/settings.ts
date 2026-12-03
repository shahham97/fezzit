import "server-only";
import { cache } from "react";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { CACHE_TAGS, getCachedSettingsRows } from "@/lib/cache";
import { settingsDefaults, settingsSchemas, type Settings, type SettingsKey } from "@/lib/settings-schema";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep-merge stored JSON over defaults, then validate; invalid stored data falls back to defaults. */
function resolve<K extends SettingsKey>(key: K, stored: unknown): Settings<K> {
  const defaults = settingsDefaults[key];
  if (!isRecord(stored)) return defaults;
  const merged: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const [k, v] of Object.entries(stored)) {
    const d = merged[k];
    merged[k] = isRecord(d) && isRecord(v) ? { ...d, ...v } : v;
  }
  const parsed = settingsSchemas[key].safeParse(merged);
  return parsed.success ? (parsed.data as Settings<K>) : defaults;
}

const loadAll = cache(async (): Promise<Map<string, unknown>> => {
  try {
    const entries = await getCachedSettingsRows();
    return new Map(entries);
  } catch (err) {
    console.error("[settings] failed to load, using defaults", err);
    return new Map();
  }
});

export async function getSettings<K extends SettingsKey>(key: K): Promise<Settings<K>> {
  const all = await loadAll();
  return resolve(key, all.get(key));
}

export async function saveSettings<K extends SettingsKey>(key: K, value: Settings<K>): Promise<void> {
  const parsed = settingsSchemas[key].parse(value);
  await db.siteSetting.upsert({
    where: { key },
    create: { key, value: parsed },
    update: { value: parsed },
  });
  revalidateTag(CACHE_TAGS.settings);
}
