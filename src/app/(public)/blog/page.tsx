import type { Metadata } from "next";
import Link from "next/link";
import { getCachedBlogList } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import CtaSection from "@/components/public/CtaSection";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Blog & Insights",
    description: "Practical articles on web engineering, technical SEO, and business workflow automation.",
    path: "/blog",
  });
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const { categories, posts } = await getCachedBlogList(category);

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteUrl("/blog")}#blog`,
    url: siteUrl("/blog"),
    name: "Blog & Insights",
    description: "Practical articles on web engineering, technical SEO, and business workflow automation.",
    publisher: { "@id": `${siteUrl()}/#organization` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }} />
      <section className="border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-6">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Insights</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
              Notes on engineering, search &amp; automation.
            </h1>
            <p className="text-base text-steel leading-relaxed">
              Practical perspectives from building fast websites, custom applications and automated operations.
            </p>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                href="/blog"
                className={`rounded-full px-3.5 py-1.5 text-xs border transition ${
                  !category ? "border-gold bg-gold/15 text-gold" : "border-white/12 text-steel hover:text-silver"
                }`}
              >
                All articles
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/blog?category=${cat.slug}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs border transition ${
                    category === cat.slug
                      ? "border-gold bg-gold/15 text-gold"
                      : "border-white/12 text-steel hover:text-silver"
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        {posts.length === 0 ? (
          <div className="rounded-2xl glass-panel p-12 text-center text-sm text-steel">
            No published articles in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group rounded-2xl glass-panel glass-panel-hover overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {post.featuredImage && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={post.featuredImage}
                      alt={post.featuredImageAlt || post.title}
                      loading="lazy"
                      decoding="async"
                      className="h-44 w-full object-cover border-b border-white/[0.07]"
                    />
                  )}
                  <div className="p-6">
                    <div className="flex items-center justify-between text-[11px] text-steel">
                      <span className="text-gold uppercase tracking-wider">{post.category?.name ?? "Insight"}</span>
                      <span>{post.readingMinutes} min read</span>
                    </div>
                    <h2 className="mt-3 font-display text-xl font-semibold text-silver group-hover:text-gold transition-colors">
                      {post.title}
                    </h2>
                    {post.excerpt && <p className="mt-2.5 text-sm text-steel leading-relaxed line-clamp-3">{post.excerpt}</p>}
                  </div>
                </div>
                <div className="px-6 pb-6 text-xs text-steel">
                  {post.publishedAt ? formatDate(post.publishedAt) : formatDate(post.createdAt)} · {post.authorName}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <CtaSection />
    </>
  );
}
