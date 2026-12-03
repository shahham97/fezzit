/** Small colour toolkit for deriving coordinated project-card themes. Pure functions. */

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

const OBSIDIAN: RGB = { r: 13, g: 17, b: 24 };
const SILVER: RGB = { r: 232, g: 233, b: 236 };
const GOLD: RGB = { r: 198, g: 168, b: 117 };

/** Pick the most "brand-like" colour: saturated and not near-white/black. */
export function pickBrandColor(candidates: Array<string | null | undefined>): RGB | null {
  const parsed = candidates.map(parseColor).filter((c): c is RGB => c !== null);
  const scored = parsed
    .map((c) => {
      const l = luminance(c);
      const penalty = l > 0.85 || l < 0.02 ? 0.6 : 0;
      return { c, score: saturation(c) - penalty };
    })
    .sort((a, b) => b.score - a.score);
  return scored[0]?.c ?? null;
}

/** Derive a dark, site-coherent card theme tinted by the project's brand colour. */
export function deriveTheme(brand: RGB | null, secondary?: RGB | null) {
  const primary = brand ?? GOLD;
  let accent = primary;
  // Ensure the accent reads on a dark card
  for (let i = 0; i < 6 && contrast(accent, OBSIDIAN) < 3.2; i++) accent = mix(accent, SILVER, 0.25);
  const background = mix(OBSIDIAN, primary, 0.16);
  const sec = secondary ?? mix(primary, SILVER, 0.45);
  return {
    themePrimary: toHex(accent),
    themeSecondary: toHex(sec),
    themeBackground: toHex(background),
    themeForeground: toHex(SILVER),
  };
}

export function isHexColor(s: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(s);
}
