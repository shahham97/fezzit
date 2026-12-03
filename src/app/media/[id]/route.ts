import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!id || id.length > 64) return new NextResponse("Not found", { status: 404 });

  const asset = await db.mediaAsset.findUnique({
    where: { id },
    select: { data: true, mimeType: true, sha256: true },
  });
  if (!asset) return new NextResponse("Not found", { status: 404 });

  const headers: Record<string, string> = {
    "Content-Type": asset.mimeType,
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: `"${asset.sha256}"`,
    "X-Content-Type-Options": "nosniff",
  };
  if (asset.mimeType === "image/svg+xml") {
    headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
  }

  return new NextResponse(Buffer.from(asset.data), { status: 200, headers });
}
