import type { Project } from "@prisma/client";

export default function ProjectCard({ project }: { project: Project }) {
  const logo = project.logoUrl || project.faviconUrl;
  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-between rounded-2xl p-6 overflow-hidden border transition-all duration-300 hover:-translate-y-1"
      style={{
        background: `linear-gradient(150deg, ${project.themeBackground} 0%, #0B0F16 100%)`,
        borderColor: `${project.themePrimary}38`,
        color: project.themeForeground,
      }}
    >
      {/* Subtle brand accent top hairline */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px] opacity-75 group-hover:opacity-100 transition-opacity"
        style={{ background: `linear-gradient(90deg, ${project.themePrimary}, ${project.themeSecondary})` }}
      />

      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div
            className="h-12 w-12 rounded-xl flex items-center justify-center overflow-hidden border p-2 shrink-0"
            style={{ backgroundColor: "#232B38", borderColor: `${project.themePrimary}45` }}
          >
            {logo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={logo} alt={`${project.title} logo`} className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="font-display text-lg font-semibold" style={{ color: project.themePrimary }}>
                {project.title.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border"
            style={{
              borderColor: `${project.themePrimary}45`,
              color: project.themePrimary,
              backgroundColor: `${project.themePrimary}14`,
            }}
          >
            Visit live
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </span>
        </div>

        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight">{project.title}</h3>
          <p className="mt-2 text-sm opacity-80 leading-relaxed line-clamp-3">
            {project.description || `Live digital experience at ${project.host}.`}
          </p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs opacity-75">
        <span className="truncate">{project.host}</span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.themePrimary }} />
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.themeSecondary }} />
        </span>
      </div>
    </a>
  );
}
