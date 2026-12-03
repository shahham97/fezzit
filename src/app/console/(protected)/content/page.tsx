import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import ContentClient from "./ContentClient";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const [general, home, about, cta, seo, navItems, footerLinks, legalPages] = await Promise.all([
    getSettings("general"),
    getSettings("home"),
    getSettings("about"),
    getSettings("cta"),
    getSettings("seo"),
    db.navigationItem.findMany({ orderBy: { order: "asc" } }),
    db.footerLink.findMany({ orderBy: [{ group: "asc" }, { order: "asc" }] }),
    db.page.findMany({ orderBy: { slug: "asc" } }),
  ]);

  return (
    <ContentClient
      general={general}
      home={home}
      about={about}
      cta={cta}
      seo={seo}
      navItems={navItems}
      footerLinks={footerLinks}
      legalPages={legalPages}
    />
  );
}
