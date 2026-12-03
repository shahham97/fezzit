import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/hosts";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSettings("seo");
  if (!seo.allowIndexing) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/console/"],
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
