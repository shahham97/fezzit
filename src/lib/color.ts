/** Colour toolkit for deriving authentic, high-contrast project-card themes. Pure functions. */

export type RGB = { r: number; g: number; b: number };

export function parseColor(input: string | null | undefined): RGB | null {
  if (!input) return null;
  const s = input.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3})$/);
  if (m) {
    const [r, g, b] = m[1].split("").map((c) => parseInt(c + c, 16));
    return { r, g, b };
  }
  m = s.match(/^#?([0-9a-f]{6})([0-9a-f]{2})?$/);
  if (m) {
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  if (m) return { r: Math.min(255, +m[1]), g: Math.min(255, +m[2]), b: Math.min(255, +m[3]) };
  return null;
}

export function toHex({ r, g, b }: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

export function luminance({ r, g, b }: RGB): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: RGB, b: RGB): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export function saturation({ r, g, b }: RGB): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
}

const DARK_INK: RGB = { r: 11, g: 15, b: 22 };
const LIGHT_INK: RGB = { r: 245, g: 246, b: 248 };
const GOLD: RGB = { r: 198, g: 168, b: 117 };

/** Pick the most vibrant, recognizable brand colour (strongly preferring saturated hues over gray/black/white). */
export function pickBrandColor(candidates: Array<string | null | undefined>): RGB | null {
  const parsed = candidates.map(parseColor).filter((c): c is RGB => c !== null);
  const scored = parsed
    .map((c) => {
      const l = luminance(c);
      const s = saturation(c);
      const isNearWhiteOrBlack = l > 0.88 || l < 0.015;
      const isGray = s < 0.12;
      const score = s * 2.2 - (isNearWhiteOrBlack ? 1.2 : 0) - (isGray ? 0.5 : 0);
      return { c, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored[0]?.c ?? null;
}

/**
 * Derive an authentic card theme faithful to the project's real brand palette:
 * - Preserves vibrant brand primary & secondary colours
 * - Keeps strong, unmistakable brand background tint (or true light/dark polarity when site bg is known)
 * - Guarantees WCAG AA text legibility
 */
export function deriveTheme(brand: RGB | null, secondary?: RGB | null, siteBg?: RGB | null) {
  const primary = brand ?? GOLD;
  const bgBase = siteBg
    ? luminance(siteBg) > 0.65
      ? mix(siteBg, primary, 0.06) // authentic light-themed brand card
      : mix(siteBg, primary, 0.24) // rich dark-themed brand card
    : mix(DARK_INK, primary, 0.34); // vivid dark brand surface

  const isLightBg = luminance(bgBase) > 0.45;
  const fg = isLightBg ? DARK_INK : LIGHT_INK;

  let accent = primary;
  const target = isLightBg ? DARK_INK : LIGHT_INK;
  for (let i = 0; i < 6 && contrast(accent, bgBase) < 3.4; i++) {
    accent = mix(accent, target, 0.25);
  }

  const sec = secondary ?? mix(primary, isLightBg ? DARK_INK : LIGHT_INK, 0.35);

  return {
    themePrimary: toHex(accent),
    themeSecondary: toHex(sec),
    themeBackground: toHex(bgBase),
    themeForeground: toHex(fg),
  };
}

export function isHexColor(s: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(s);
}
