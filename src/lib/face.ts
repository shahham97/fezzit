import "server-only";

export const FACE_DESCRIPTOR_LENGTH = 128;
/**
 * Standard FaceNet 128-d Euclidean distance threshold.
 * Same person across different cameras/lighting typically scores 0.25–0.48;
 * different people typically score 0.65–1.05+.
 */
export const FACE_MATCH_THRESHOLD = 0.54;

export function parseFaceDescriptor(raw: unknown): number[] | null {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim() || raw.length > 8192) return null;
    try {
      arr = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(arr) || arr.length !== FACE_DESCRIPTOR_LENGTH) return null;
  const out: number[] = new Array(FACE_DESCRIPTOR_LENGTH);
  for (let i = 0; i < FACE_DESCRIPTOR_LENGTH; i++) {
    const n = Number(arr[i]);
    if (!Number.isFinite(n) || Math.abs(n) > 4) return null;
    out[i] = n;
  }
  return out;
}

export function parseStoredDescriptors(raw: unknown): number[][] {
  if (!Array.isArray(raw)) return [];
  const valid: number[][] = [];
  for (const item of raw) {
    const d = parseFaceDescriptor(item);
    if (d) valid.push(d);
    if (valid.length >= 5) break;
  }
  return valid;
}

export function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < FACE_DESCRIPTOR_LENGTH; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function matchFaceDescriptor(
  live: number[],
  enrolled: number[][],
  threshold = FACE_MATCH_THRESHOLD,
): { matched: boolean; bestDistance: number } {
  if (enrolled.length === 0) return { matched: false, bestDistance: Infinity };
  let best = Infinity;
  for (const ref of enrolled) {
    const d = euclideanDistance(live, ref);
    if (d < best) best = d;
  }
  return { matched: best <= threshold, bestDistance: best };
}
