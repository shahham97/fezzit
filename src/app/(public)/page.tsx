import Link from "next/link";
import { getCachedHomeData } from "@/lib/cache";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import Hero3DWrapper from "@/components/public/Hero3DWrapper";
import ServiceIcon from "@/components/public/ServiceIcon";
import ProjectCard from "@/components/public/ProjectCard";
import CtaSection from "@/components/public/CtaSection";
import MotionReveal from "@/components/public/MotionReveal";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const showSamples = env().SHOW_SAMPLE_REVIEWS === "true";

  const [home, { techCategories, featuredServices, totalServices, projects, reviews, posts }] = await Promise.all([
    getSettings("home"),
    getCachedHomeData(showSamples),
  ]);

  return (
    <>
      {/* 6.1 — Premium 3D Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 72% 45%, rgba(21,28,38,0.75) 0%, rgba(9,11,16,0) 70%), radial-gradient(35% 35% at 15% 20%, rgba(198,168,117,0.08) 0%, transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 pt-10 pb-16 sm:pt-14 sm:pb-22 lg:pt-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-gold">
              <span className="h-px w-6 bg-gold/60" />
              {home.heroEyebrow}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-silver leading-[1.08]">
              {home.heroHeadline}{" "}
              <span className="text-gold">{home.heroHighlight}</span>
            </h1>
            <p className="text-base sm:text-lg text-steel leading-relaxed max-w-xl">
              {home.heroSubheadline}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                href={home.heroPrimaryCta.href}
                className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-obsidian hover:opacity-90 transition"
              >
                {home.heroPrimaryCta.label}
                <span aria-hidden>→</span>
              </Link>
              <Link
                href={home.heroSecondaryCta.href}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-midnight/40 px-6 py-3 text-sm font-medium text-silver hover:border-gold/50 transition"
              >
                {home.heroSecondaryCta.label}
              </Link>
            </div>
            <div className="pt-6 border-t border-white/[0.07] grid grid-cols-3 gap-6 max-w-md text-xs">
              <div>
                <p className="font-display text-lg font-semibold text-silver">{totalServices}+</p>
                <p className="text-steel mt-0.5">Core Capabilities</p>
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-silver">AU &amp; EU</p>
                <p className="text-steel mt-0.5">Target Markets</p>
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-silver">2025</p>
                <p className="text-steel mt-0.5">Founded</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center">
            <Hero3DWrapper hint={home.heroHint} />
          </div>
        </div>
      </section>

      {/* 6.2 — Technology Expertise */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-24">
        <MotionReveal>
          <div className="max-w-2xl space-y-3">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.expertiseEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-silver">
              {home.expertiseHeading}
            </h2>
            <p className="text-sm sm:text-base text-steel leading-relaxed">{home.expertiseIntro}</p>
          </div>
        </MotionReveal>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {techCategories.map((cat, idx) => (
            <MotionReveal key={cat.id} delay={idx * 0.08}>
              <div className="h-full rounded-2xl glass-panel p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-silver">{cat.name}</h3>
                    <span className="text-[11px] font-mono text-gold/80">0{idx + 1}</span>
                  </div>
                  {cat.description && <p className="mt-2 text-xs text-steel leading-relaxed">{cat.description}</p>}
                  <ul className="mt-6 space-y-3">
                    {cat.technologies.map((tech) => (
                      <li key={tech.id} className="border-t border-white/[0.06] pt-3 first:border-t-0 first:pt-0">
                        <p className="text-sm font-medium text-silver">{tech.name}</p>
                        {tech.description && <p className="text-xs text-steel mt-0.5">{tech.description}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 6.3 — Our Services */}
      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.servicesEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-silver">
                {home.servicesHeading}
              </h2>
              <p className="text-sm sm:text-base text-steel leading-relaxed">{home.servicesIntro}</p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline shrink-0"
            >
              View all {totalServices} services <span aria-hidden>→</span>
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredServices.map((svc, idx) => (
              <MotionReveal key={svc.id} delay={Math.min(idx * 0.04, 0.25)}>
                <Link
                  href={`/services/${svc.slug}`}
                  className="group h-full flex flex-col justify-between rounded-2xl glass-panel glass-panel-hover p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold border border-gold/20">
                        <ServiceIcon name={svc.icon} className="w-5 h-5" />
                      </div>
                      {svc.category && (
                        <span className="text-[10px] uppercase tracking-wider text-steel">{svc.category.name}</span>
                      )}
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold text-silver group-hover:text-gold transition-colors">
                      {svc.name}
                    </h3>
                    <p className="mt-2 text-xs text-steel leading-relaxed line-clamp-3">{svc.summary}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-silver/80 group-hover:text-gold transition-colors">
                    <span>Explore service</span>
                    <span aria-hidden>→</span>
                  </div>
                </Link>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Approach */}
      <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-24">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.approachEyebrow}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-silver">
            {home.approachHeading}
          </h2>
        </div>
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {home.approachSteps.map((step, i) => (
            <div key={step.title} className="border-t border-gold/30 pt-5 space-y-2">
              <span className="text-xs font-mono text-gold">0{i + 1}</span>
              <h3 className="font-display text-lg font-semibold text-silver">{step.title}</h3>
              <p className="text-sm text-steel leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Our Projects */}
      {projects.length > 0 && (
        <section className="border-t border-white/[0.07] bg-[#0b0e15] py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.projectsEyebrow}</p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-silver">
                  {home.projectsHeading}
                </h2>
                <p className="text-sm sm:text-base text-steel leading-relaxed">{home.projectsIntro}</p>
              </div>
              <Link href="/projects" className="text-sm font-medium text-gold hover:underline shrink-0">
                All projects →
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Client Reviews (authentic only in prod; sample badge in dev if enabled) */}
      {reviews.length > 0 && (
        <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.reviewsEyebrow}</p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-silver">{home.reviewsHeading}</h2>
            </div>
            <Link href="/reviews" className="text-sm text-gold hover:underline">
              All reviews →
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl glass-panel p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-0.5 text-gold text-sm" aria-label={`${rev.rating} out of 5 stars`}>
                      {"★".repeat(Math.max(1, Math.min(5, rev.rating)))}
                    </div>
                  </div>
                  <p className="text-sm text-silver/90 leading-relaxed">&ldquo;{rev.body}&rdquo;</p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
                  <div className="h-9 w-9 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-xs font-semibold text-gold">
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
        </section>
      )}

      {/* Latest Insights */}
      {posts.length > 0 && (
        <section className="border-t border-white/[0.07] bg-[#0b0e15] py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-gold">{home.insightsEyebrow}</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-silver">
                  {home.insightsHeading}
                </h2>
              </div>
              <Link href="/blog" className="text-sm text-gold hover:underline">
                Read all insights →
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group rounded-2xl glass-panel glass-panel-hover p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-steel">
                      <span className="text-gold uppercase tracking-wider">{post.category?.name ?? "Insight"}</span>
                      <span>{post.readingMinutes} min read</span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-semibold text-silver group-hover:text-gold transition-colors">
                      {post.title}
                    </h3>
                    {post.excerpt && <p className="mt-2 text-xs text-steel leading-relaxed line-clamp-3">{post.excerpt}</p>}
                  </div>
                  <p className="mt-6 text-[11px] text-steel">
                    {post.publishedAt ? formatDate(post.publishedAt) : formatDate(post.createdAt)} · {post.authorName}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Project Inquiry CTA above footer */}
      <CtaSection />
    </>
  );
}
