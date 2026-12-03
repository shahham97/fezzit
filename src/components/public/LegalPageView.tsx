import { getCachedLegalPage } from "@/lib/cache";
import { sanitizeRichText } from "@/lib/sanitize";
import { formatDate } from "@/lib/utils";

export default async function LegalPageView({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
  const page = await getCachedLegalPage(slug);
  return (
    <article className="mx-auto max-w-4xl px-5 sm:px-8 py-16 sm:py-24 space-y-8">
      <header className="space-y-3 border-b border-white/[0.08] pb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-gold">Legal</p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-silver">
          {page?.title ?? fallbackTitle}
        </h1>
        {page && <p className="text-xs text-steel">Last updated: {formatDate(page.updatedAt)}</p>}
      </header>
      <div
        className="prose-obsidian"
        dangerouslySetInnerHTML={{
          __html: sanitizeRichText(page?.content ?? "<p>This legal page can be edited from Admin → Content.</p>"),
        }}
      />
    </article>
  );
}
