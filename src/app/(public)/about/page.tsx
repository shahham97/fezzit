import type { Metadata } from "next";
import { siteUrl } from "@/lib/hosts";
import { buildPageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { initialsOf } from "@/lib/utils";
import CtaSection from "@/components/public/CtaSection";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "About Us",
    description:
      "Founded in early 2025, Hammad Saif Corp. builds software, websites, SEO and automation for businesses in Australia and Europe.",
    path: "/about",
  });
}

export default async function AboutPage() {
  const [about, general] = await Promise.all([getSettings("about"), getSettings("general")]);
  const paragraphs = about.story.split(/\n+/).filter(Boolean);

  const aboutSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${siteUrl("/about")}#webpage`,
        url: siteUrl("/about"),
        name: `About ${general.legalName}`,
        description: about.intro,
        about: { "@id": `${siteUrl()}/#organization` },
      },
      {
        "@type": "Person",
        "@id": `${siteUrl("/about")}#founder`,
        name: about.founderName,
        jobTitle: about.founderRole,
        alumniOf: about.founderEducation
          ? { "@type": "CollegeOrUniversity", name: about.founderEducation }
          : undefined,
        description: about.founderBio,
        worksFor: { "@id": `${siteUrl()}/#organization` },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
      <section className="border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">
            About {general.legalName} · Founded {general.foundedYear}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
            {about.heading}
          </h1>
          <p className="text-base sm:text-lg text-steel leading-relaxed">{about.intro}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-5 text-silver/85 leading-relaxed">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl glass-panel p-6 space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-gold">Mission</p>
            <p className="text-sm text-silver/90 leading-relaxed">{about.mission}</p>
          </div>
          <div className="rounded-2xl glass-panel p-6 space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-gold">International Focus</p>
            <p className="text-sm text-silver/90 leading-relaxed">{about.markets}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.07] bg-[#0b0e15] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Principles</p>
            <h2 className="font-display text-3xl font-semibold text-silver">How we work</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {about.values.map((v, i) => (
              <div key={v.title} className="rounded-2xl glass-panel p-6 space-y-2">
                <span className="text-xs font-mono text-gold">0{i + 1}</span>
                <h3 className="font-display text-lg font-semibold text-silver">{v.title}</h3>
                <p className="text-sm text-steel leading-relaxed">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Understated Founder / CEO Profile */}
      <section className="border-t border-white/[0.07] mx-auto max-w-7xl px-5 sm:px-8 py-20">
        <div className="rounded-2xl glass-panel p-8 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-3 flex md:justify-center">
            <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-midnight to-obsidian border border-gold/35 flex items-center justify-center">
              <span className="font-display text-2xl font-semibold text-gold">{initialsOf(about.founderName)}</span>
            </div>
          </div>
          <div className="md:col-span-9 space-y-3">
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Leadership</p>
            <h2 className="font-display text-2xl font-semibold text-silver">{about.founderName}</h2>
            <p className="text-sm text-steel">
              {about.founderRole} · {about.founderEducation}
            </p>
            <p className="text-sm text-silver/85 leading-relaxed max-w-2xl">{about.founderBio}</p>
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
