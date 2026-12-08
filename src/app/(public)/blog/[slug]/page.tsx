import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedBlogPost } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { sanitizeRichText } from "@/lib/sanitize";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import CtaSection from "@/components/public/CtaSection";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCachedBlogPost(slug);
  if (!data) {
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  }
  const { post } = data;
  return buildPageMetadata({
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || undefined,
    path: `/blog/${post.slug}`,
    canonicalUrl: post.canonicalUrl,
    image: post.ogImage || post.featuredImage,
    type: "article",
    publishedTime: new Date(post.publishedAt ?? post.createdAt).toISOString(),
    modifiedTime: new Date(post.updatedAt).toISOString(),
    authors: [post.authorName],
    noindex: post.noindex,
    nofollow: post.noindex,
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCachedBlogPost(slug);
  if (!data) notFound();
  const { post, related } = data;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt || post.metaDescription || undefined,
    author: { "@type": "Person", name: post.authorName, url: siteUrl("/about") },
    publisher: { "@id": `${siteUrl()}/#organization` },
    datePublished: new Date(post.publishedAt ?? post.createdAt).toISOString(),
    dateModified: new Date(post.updatedAt).toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": siteUrl(`/blog/${post.slug}`) },
    image: absoluteUrl(post.ogImage || post.featuredImage) ?? siteUrl("/opengraph-image"),
    ...(post.category?.name ? { articleSection: post.category.name } : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Blog", item: siteUrl("/blog") },
      { "@type": "ListItem", position: 3, name: post.title, item: siteUrl(`/blog/${post.slug}`) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <article className="mx-auto max-w-4xl px-5 sm:px-8 py-16 sm:py-20 space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-steel flex items-center gap-2">
          <Link href="/" className="hover:text-silver">Home</Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-silver">Blog</Link>
          <span>/</span>
          <span className="text-gold truncate">{post.title}</span>
        </nav>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-steel">
            {post.category && <span className="text-gold uppercase tracking-wider">{post.category.name}</span>}
            <span>·</span>
            <span>{formatDate(post.publishedAt ?? post.createdAt)}</span>
            <span>·</span>
            <span>{post.readingMinutes} min read</span>
            <span>·</span>
            <span>By {post.authorName}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-silver leading-tight">
            {post.title}
          </h1>
          {post.excerpt && <p className="text-lg text-steel leading-relaxed">{post.excerpt}</p>}
        </header>

        {post.featuredImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={post.featuredImage}
            alt={post.featuredImageAlt || post.title}
            fetchPriority="high"
            decoding="async"
            className="w-full max-h-[460px] object-cover rounded-2xl border border-white/10"
          />
        )}

        <div
          className="prose-obsidian pt-2"
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(post.content) }}
        />

        {post.tags.length > 0 && (
          <div className="pt-8 border-t border-white/[0.08] flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <span key={t.id} className="rounded-full border border-white/12 px-3 py-1 text-xs text-steel">
                #{t.name}
              </span>
            ))}
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="border-t border-white/[0.07] bg-[#0b0e15] py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-6">
            <h2 className="font-display text-2xl font-semibold text-silver">Related articles</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((r) => (
                <Link key={r.id} href={`/blog/${r.slug}`} className="rounded-2xl glass-panel glass-panel-hover p-6 space-y-2">
                  <p className="text-[11px] text-gold">{r.readingMinutes} min read</p>
                  <h3 className="font-display text-lg font-semibold text-silver">{r.title}</h3>
                  {r.excerpt && <p className="text-xs text-steel line-clamp-2">{r.excerpt}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaSection />
    </>
  );
}
