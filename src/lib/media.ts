import "server-only";
import sharp from "sharp";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/security";

export const MAX_MEDIA_BYTES = 2 * 1024 * 1024;

export type ImageMime = "image/png" | "image/jpeg" | "image/gif" | "image/webp" | "image/x-icon" | "image/svg+xml" | "image/avif";

/** Identify an image by magic bytes — never trust the declared Content-Type or file extension. */
export function detectImageType(buf: Buffer): ImageMime | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(4, 12).toString("ascii").startsWith("ftypavi")) return "image/avif";
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) return "image/x-icon";
  const head = buf.subarray(0, 1024).toString("utf8").replace(/^\uFEFF/, "").trimStart().toLowerCase();
  if ((head.startsWith("<?xml") || head.startsWith("<svg") || head.startsWith("<!--")) && head.includes("<svg")) {
    return "image/svg+xml";
  }
  return null;
}

export async function storeMedia(buf: Buffer, filename: string, alt?: string): Promise<{ id: string; mimeType: ImageMime; width: number | null; height: number | null }> {
  if (buf.length > MAX_MEDIA_BYTES) throw new Error("Image is larger than 2 MB.");
  const mimeType = detectImageType(buf);
  if (!mimeType) throw new Error("Unsupported or invalid image file.");
  const hash = sha256(buf);
  const existing = await db.mediaAsset.findFirst({ where: { sha256: hash }, select: { id: true, width: true, height: true } });
  if (existing) return { id: existing.id, mimeType, width: existing.width, height: existing.height };

  let width: number | null = null;
  let height: number | null = null;
  if (mimeType !== "image/x-icon") {
    try {
      const meta = await sharp(buf, { animated: false }).metadata();
      width = meta.width ?? null;
      height = meta.height ?? null;
    } catch {
      if (mimeType !== "image/svg+xml") throw new Error("The image could not be decoded.");
    }
  }
  const asset = await db.mediaAsset.create({
    data: {
      filename: filename.replace(/[^\w.\-]+/g, "_").slice(0, 180) || "image",
      mimeType,
      size: buf.length,
      width,
      height,
      sha256: hash,
      alt: alt?.slice(0, 255),
      data: new Uint8Array(buf),
    },
    select: { id: true },
  });
  return { id: asset.id, mimeType, width, height };
}

export function mediaPath(id: string): string {
  return `/media/${id}`;
}
