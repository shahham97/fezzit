import type { Metadata } from "next";
import { getCachedProjects } from "@/lib/cache";
import { siteUrl } from "@/lib/hosts";
import ProjectCard from "@/components/public/ProjectCard";
import CtaSection from "@/components/public/CtaSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Projects",
  description: "Explore live websites and digital platforms delivered by Fezzit Technologies.",
  alternates: { canonical: siteUrl("/projects") },
};

export default async function ProjectsPage() {
  const projects = await getCachedProjects();

  return (
    <>
      <section className="border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Our Projects</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-silver">
            Live work on the open web.
          </h1>
          <p className="text-base text-steel leading-relaxed">
            Every card links directly to the live website, styled dynamically with branding extracted from the project itself.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        {projects.length === 0 ? (
          <div className="rounded-2xl glass-panel p-12 text-center space-y-3">
            <p className="font-display text-xl text-silver">Portfolio showcase updating</p>
            <p className="text-sm text-steel max-w-md mx-auto">
              Published client projects added through the Fezzit administration portal will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <CtaSection />
    </>
  );
}
