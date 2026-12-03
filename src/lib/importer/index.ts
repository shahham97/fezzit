import "server-only";
import { parse, type HTMLElement } from "node-html-parser";
import sharp from "sharp";
import { deriveTheme, parseColor, pickBrandColor, toHex, type RGB } from "@/lib/color";
import { detectImageType, MAX_MEDIA_BYTES, storeMedia } from "@/lib/media";
import { safeFetch, SafeFetchError, assertSafeUrl } from "@/lib/importer/safe-fetch";

export type ImportedAsset = { sourceUrl: string; mediaId: string | null };

export type ImportResult = {
  finalUrl: string;
  host: string;
  title: string;
  description: string | null;
  logo: ImportedAsset | null;
  favicon: ImportedAsset | null;
  ogImage: ImportedAsset | null;
  theme: ReturnType<typeof deriveTheme>;
  status: "SUCCESS" | "PARTIAL";
  warnings: string[];
  metadata: Record<string, string | string[] | null>;
};

export function normalizeProjectUrl(input: string): string {
  const trimmed = input.trim();
  const withProto = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = assertSafeUrl(withProto);
  url.hash = "";
  return url.toString();
}

const GENERIC_TITLES = /^(home|homepage|home page|welcome|index|start|main)$/i;

function cleanTitle(raw: string): string {
  const decoded = raw.replace(/\s+/g, " ").trim();
  const parts = decoded.split(/\s+[|–—\-:·•]\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return decoded.slice(0, 200);
  const meaningful = parts.filter((p) => !GENERIC_TITLES.test(p));
  return (meaningful.sort((a, b) => a.length - b.length)[0] ?? parts[0]).slice(0, 200);
}

type JsonLdNode = Record<string, unknown>;

function collectJsonLd(root: HTMLElement): JsonLdNode[] {
  const out: JsonLdNode[] = [];
  const visit = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      const node = v as JsonLdNode;
      out.push(node);
      if (node["@graph"]) visit(node["@graph"]);
      if (node.publisher) visit(node.publisher);
    }
  };
  for (const s of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      visit(JSON.parse(s.text));
    } catch {
      /* ignore malformed JSON-LD */
    }
  }
  return out;
}

function typeIncludes(node: JsonLdNode, types: string[]): boolean {
  const t = node["@type"];
  const list = Array.isArray(t) ? t : [t];
  return list.some((x) => typeof x === "string" && types.includes(x));
}

function jsonLdImage(v: unknown): string | null {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return jsonLdImage(v[0]);
  if (v && typeof v === "object") {
    const o = v as JsonLdNode;
    return typeof o.url === "string" ? o.url : typeof o.contentUrl === "string" ? o.contentUrl : null;
  }
  return null;
}

function meta(root: HTMLElement, ...keys: string[]): string | null {
  for (const k of keys) {
    const el =
      root.querySelector(`meta[property="${k}"]`) ??
      root.querySelector(`meta[name="${k}"]`) ??
      root.querySelector(`meta[itemprop="${k}"]`);
    const c = el?.getAttribute("content")?.trim();
    if (c) return c;
  }
  return null;
}

function abs(href: string | null | undefined, base: string): string | null {
  if (!href) return null;
  try {
    const u = new URL(href.trim(), base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function iconCandidates(root: HTMLElement, base: string): string[] {
  const links = root.querySelectorAll("link[rel]").filter((l) => /icon/i.test(l.getAttribute("rel") ?? ""));
  const scored = links
    .map((l) => {
      const sizes = l.getAttribute("sizes") ?? "";
      const size = Number(sizes.split("x")[0]) || (/apple-touch/i.test(l.getAttribute("rel") ?? "") ? 180 : 32);
      const isSvg = /svg/i.test(l.getAttribute("type") ?? "") || /\.svg(\?|$)/i.test(l.getAttribute("href") ?? "");
      return { href: abs(l.getAttribute("href"), base), score: isSvg ? 1000 : size };
    })
    .filter((x): x is { href: string; score: number } => Boolean(x.href))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.href);
  const fallback = abs("/favicon.ico", base);
  return [...new Set([...scored, ...(fallback ? [fallback] : [])])];
}

function logoCandidates(root: HTMLElement, base: string, ld: JsonLdNode[]): string[] {
  const out: string[] = [];
  for (const node of ld) {
    if (typeIncludes(node, ["Organization", "Corporation", "LocalBusiness", "Brand", "WebSite", "ProfessionalService"])) {
      const l = abs(jsonLdImage(node.logo), base);
      if (l) out.push(l);
    }
  }
  const itemprop = root.querySelector('[itemprop="logo"]');
  const ip = abs(itemprop?.getAttribute("content") ?? itemprop?.getAttribute("src"), base);
  if (ip) out.push(ip);
  const scope = root.querySelector("header") ?? root;
  for (const img of scope.querySelectorAll("img").slice(0, 40)) {
    const hint = `${img.getAttribute("class") ?? ""} ${img.getAttribute("id") ?? ""} ${img.getAttribute("alt") ?? ""} ${img.getAttribute("src") ?? ""}`;
    if (/logo|brand/i.test(hint)) {
      const src = img.getAttribute("src") ?? img.getAttribute("data-src");
      const a = src && !src.startsWith("data:") ? abs(src, base) : null;
      if (a) out.push(a);
    }
  }
  return [...new Set(out)];
}

async function fetchImage(url: string, label: string): Promise<ImportedAsset | null> {
  try {
    const res = await safeFetch(url, { accept: "image/avif,image/webp,image/svg+xml,image/*;q=0.8", maxBytes: MAX_MEDIA_BYTES, timeoutMs: 7000 });
    if (res.status !== 200 || res.body.length === 0) return null;
    if (!detectImageType(res.body)) return null;
    const name = `${label}-${new URL(res.url).hostname}`;
    const stored = await storeMedia(res.body, name, label);
    return { sourceUrl: res.url, mediaId: stored.id };
  } catch {
    return null;
  }
}

async function firstImage(urls: string[], label: string, max = 3): Promise<ImportedAsset | null> {
  for (const u of urls.slice(0, max)) {
    const r = await fetchImage(u, label);
    if (r) return r;
  }
  return null;
}

async function vibrantFromMedia(buf: Buffer | null): Promise<RGB | null> {
  if (!buf) return null;
  try {
    const { data, info } = await sharp(buf)
      .resize(48, 48, { fit: "inside" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    let best: RGB | null = null;
    let bestScore = -1;
    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

    for (let i = 0; i < data.length; i += info.channels) {
      const a = data[i + 3] ?? 255;
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Quantize to 16-step buckets to group dominant hues
      const key = `${r >> 4},${g >> 4},${b >> 4}`;
      const cur = buckets.get(key) ?? { r: 0, g: 0, b: 0, count: 0 };
      cur.r += r;
      cur.g += g;
      cur.b += b;
      cur.count += 1;
      buckets.set(key, cur);
    }

    for (const bucket of buckets.values()) {
      const c: RGB = { r: bucket.r / bucket.count, g: bucket.g / bucket.count, b: bucket.b / bucket.count };
      const max = Math.max(c.r, c.g, c.b) / 255;
      const min = Math.min(c.r, c.g, c.b) / 255;
      const l = (max + min) / 2;
      const s = max === min ? 0 : l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
      if (s < 0.18 || l < 0.08 || l > 0.92) continue;
      const score = s * Math.log2(bucket.count + 1);
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best) return best;
    const { dominant } = await sharp(buf).flatten({ background: "#ffffff" }).resize(48, 48, { fit: "inside" }).stats();
    return dominant;
  } catch {
    return null;
  }
}

function cssBrandColors(root: HTMLElement): { brand: string[]; bg: string | null } {
  const brand: string[] = [];
  let bg: string | null = null;
  const css = root
    .querySelectorAll("style")
    .map((s) => s.text)
    .join("\n")
    .slice(0, 60_000);
  for (const m of css.matchAll(/--(?:primary|brand|accent|theme|gold|main)[\w-]*\s*:\s*(#[0-9a-fA-F]{3,6})/g)) {
    brand.push(m[1]);
  }
  const bgMatch = css.match(/(?:body|:root)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})/i);
  if (bgMatch) bg = bgMatch[1];
  return { brand: brand.slice(0, 8), bg };
}

async function loadMediaBuffer(id: string | null | undefined): Promise<Buffer | null> {
  if (!id) return null;
  const { db } = await import("@/lib/db");
  const row = await db.mediaAsset.findUnique({ where: { id }, select: { data: true, mimeType: true } });
  if (!row || row.mimeType === "image/x-icon") return null;
  return Buffer.from(row.data);
}

export async function importWebsite(input: string): Promise<ImportResult> {
  const startUrl = normalizeProjectUrl(input);
  const res = await safeFetch(startUrl, { maxBytes: 1_500_000, timeoutMs: 9000 });
  if (res.status >= 400) throw new SafeFetchError(`The website responded with HTTP ${res.status}.`, "HTTP_ERROR");
  if (!/html|xml/.test(res.contentType) && res.contentType !== "") {
    throw new SafeFetchError("The URL did not return an HTML page.", "NOT_HTML");
  }
  const base = res.url;
  const host = new URL(base).hostname.replace(/^www\./, "");
  const root = parse(res.body.toString("utf8"), { lowerCaseTagName: true, comment: false });
  const baseHref = abs(root.querySelector("base")?.getAttribute("href"), base) ?? base;
  const ld = collectJsonLd(root);
  const warnings: string[] = [];

  const org = ld.find((n) => typeIncludes(n, ["Organization", "Corporation", "LocalBusiness", "Brand", "ProfessionalService"]));
  const site = ld.find((n) => typeIncludes(n, ["WebSite"]));
  const rawTitle =
    meta(root, "og:site_name", "application-name") ??
    (typeof org?.name === "string" ? org.name : null) ??
    (typeof site?.name === "string" ? site.name : null) ??
    meta(root, "og:title", "twitter:title") ??
    root.querySelector("title")?.text ??
    host;
  const title = cleanTitle(rawTitle);
  const description =
    meta(root, "og:description", "description", "twitter:description") ??
    (typeof org?.description === "string" ? org.description : null) ??
    null;

  const ogUrl = abs(meta(root, "og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src"), baseHref);
  const icons = iconCandidates(root, baseHref);
  const logos = logoCandidates(root, baseHref, ld);

  // Web app manifest (theme colours + icons)
  let manifestTheme: string | null = null;
  let manifestBg: string | null = null;
  const manifestHref = abs(root.querySelector('link[rel="manifest"]')?.getAttribute("href"), baseHref);
  if (manifestHref) {
    try {
      const m = await safeFetch(manifestHref, { accept: "application/manifest+json,application/json", maxBytes: 200_000, timeoutMs: 5000 });
      const json = JSON.parse(m.body.toString("utf8")) as { theme_color?: unknown; background_color?: unknown };
      manifestTheme = typeof json.theme_color === "string" ? json.theme_color : null;
      manifestBg = typeof json.background_color === "string" ? json.background_color : null;
    } catch {
      /* manifest optional */
    }
  }

  const [logo, favicon, ogImage] = await Promise.all([
    firstImage(logos.length ? logos : icons.slice(0, 2), "logo"),
    firstImage(icons, "favicon"),
    ogUrl ? fetchImage(ogUrl, "og-image") : Promise.resolve(null),
  ]);
  if (!logo) warnings.push("No logo could be retrieved — upload one manually.");
  if (!ogImage) warnings.push("No Open Graph image found.");

  const themeMeta = meta(root, "theme-color", "msapplication-TileColor");
  const cssHints = cssBrandColors(root);
  const logoColor = await vibrantFromMedia(await loadMediaBuffer(logo?.mediaId ?? favicon?.mediaId));
  const ogColor = await vibrantFromMedia(await loadMediaBuffer(ogImage?.mediaId));
  const brand = pickBrandColor([
    ...cssHints.brand,
    logoColor ? toHex(logoColor) : null,
    themeMeta,
    manifestTheme,
    ogColor ? toHex(ogColor) : null,
  ]);
  if (!brand) warnings.push("No distinctive brand colour detected — default palette applied.");
  const secondaryCandidate = pickBrandColor(
    [ogColor ? toHex(ogColor) : null, themeMeta, ...cssHints.brand.slice(1)].filter(
      (c) => c && (!brand || toHex(parseColor(c) ?? brand) !== toHex(brand)),
    ),
  );
  const siteBg = parseColor(cssHints.bg ?? manifestBg);
  const theme = deriveTheme(brand, secondaryCandidate, siteBg);

  return {
    finalUrl: base,
    host,
    title,
    description: description ? description.replace(/\s+/g, " ").trim().slice(0, 600) : null,
    logo: logo ?? (favicon && !logos.length ? favicon : null),
    favicon,
    ogImage,
    theme,
    status: logo && description ? "SUCCESS" : "PARTIAL",
    warnings,
    metadata: {
      themeColor: themeMeta,
      manifestThemeColor: manifestTheme,
      manifestBackgroundColor: manifestBg,
      ogImage: ogUrl,
      logoCandidates: logos.slice(0, 5),
      iconCandidates: icons.slice(0, 5),
      jsonLdTypes: ld.map((n) => String(n["@type"] ?? "")).filter(Boolean).slice(0, 10),
    },
  };
}
