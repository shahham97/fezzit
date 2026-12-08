import type { Metadata } from "next";
import { getCachedReviews } from "@/lib/cache";
import { env } from "@/lib/env";
import { buildPageMetadata } from "@/lib/seo";
import CtaSection from "@/components/public/CtaSection";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const showSamples = env().SHOW_SAMPLE_REVIEWS === "true";
  const reviews = await getCachedReviews(showSamples);
  return buildPageMetadata({
    title: "Client Reviews",
    description: "Permissioned feedback from businesses partnering with Hammad Saif Corp.",
    path: "/reviews",
    noindex: reviews.length === 0,
  });
}

export default async function ReviewsPage() {
  const showSamples = env().SHOW_SAMPLE_REVIEWS === "true";
  const reviews = await getCachedReviews(showSamples);

  return (
    <>
      <section className="border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Reviews &amp; Testimonials</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
            Client perspectives.
          </h1>
          <p className="text-base text-steel leading-relaxed">
            We only publish genuine, permissioned client testimonials. No fabricated quotes or stock portraits.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        {reviews.length === 0 ? (
          <div className="rounded-2xl glass-panel p-12 text-center space-y-2">
            <p className="font-display text-xl text-silver">Verified client testimonials coming soon</p>
            <p className="text-sm text-steel max-w-md mx-auto">
              Approved client reviews published in the administration portal will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl glass-panel p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-gold text-sm" aria-label={`${rev.rating} out of 5 stars`}>
                      {"★".repeat(Math.max(1, Math.min(5, rev.rating)))}
                    </div>
                  </div>
                  <p className="text-sm text-silver/90 leading-relaxed">&ldquo;{rev.body}&rdquo;</p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
                  <div className="h-10 w-10 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-xs font-semibold text-gold">
                    {rev.initials}
                  </div>
                  <div className="text-xs">
                    <p className="font-medium text-silver">{rev.clientName}</p>
                    <p className="text-steel">
                      {[rev.role, rev.company, rev.country].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <CtaSection />
    </>
  );
}
