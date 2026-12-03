import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { MAX_MEDIA_BYTES, mediaPath, storeMedia } from "@/lib/media";
import { isSameOriginRequest, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = await rateLimit({ bucket: "admin-upload", key: admin.id, limit: 30, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) return NextResponse.json({ error: "Upload rate limit reached. Try again shortly." }, { status: 429 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: "Image must be 2 MB or smaller." }, { status: 400 });
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const stored = await storeMedia(buf, file.name, String(form.get("alt") ?? ""));
    return NextResponse.json({ ok: true, id: stored.id, url: mediaPath(stored.id), mimeType: stored.mimeType });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 400 },
    );
  }
}
