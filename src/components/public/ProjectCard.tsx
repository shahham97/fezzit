import type { Project } from "@prisma/client";
import { luminance, parseColor } from "@/lib/color";

export default function ProjectCard({ project }: { project: Project }) {
  const logo = project.logoUrl || project.faviconUrl;
  const bgRgb = parseColor(project.themeBackground);
  const isLightCard = bgRgb ? luminance(bgRgb) > 0.45 : false;
  const fg = project.themeForeground || (isLightCard ? "#0B0F16" : "#F5F6F8");

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-between rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-1.5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.75)]"
      style={{
        background: isLightCard
          ? `linear-gradient(160deg, ${project.themeBackground} 0%, ${project.themeBackground} 75%, ${project.themePrimary}18 100%)`
          : `linear-gradient(155deg, ${project.themeBackground} 0%, #090C12 100%)`,
        borderColor: `${project.themePrimary}55`,
        color: fg,
      }}
    >
      {/* Prominent brand top accent bar */}
      <div
        aria-hidden
        className="h-1.5 w-full shrink-0"
        style={{
          background: `linear-gradient(90deg, ${project.themePrimary}, ${project.themeSecondary})`,
        }}
      />

      {/* Branded Logo Stage — generous width & height so wordmarks & emblems are large and crystal clear */}
      <div
        className="relative px-6 pt-6 pb-5 flex items-center justify-between gap-4 border-b"
        style={{
          borderColor: isLightCard ? "rgba(11,15,22,0.08)" : "rgba(255,255,255,0.08)",
          background: isLightCard
            ? `linear-gradient(180deg, ${project.themePrimary}12 0%, transparent 100%)`
            : `radial-gradient(110% 100% at 15% 0%, ${project.themePrimary}28 0%, transparent 72%)`,
        }}
      >
        <div
          className="h-14 max-w-[200px] min-w-[56px] rounded-xl px-3.5 py-2 flex items-center justify-center overflow-hidden border"
          style={{
            backgroundColor: isLightCard ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.07)",
            borderColor: `${project.themePrimary}45`,
          }}
        >
          {logo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logo}
              alt={`${project.title} logo`}
              loading="lazy"
              decoding="async"
              className="max-h-10 w-auto max-w-[172px] object-contain"
            />
          ) : (
            <span className="font-display text-xl font-bold tracking-tight" style={{ color: project.themePrimary }}>
              {project.title.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>

        <span
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold border shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          style={{
            borderColor: `${project.themePrimary}70`,
            color: project.themePrimary,
            backgroundColor: `${project.themePrimary}1A`,
          }}
        >
          Visit live
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M7 17L17 7M9 7h8v8" />
          </svg>
        </span>
      </div>

      {/* Body */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight">{project.title}</h3>
          <p className="mt-2 text-sm opacity-80 leading-relaxed line-clamp-3">
            {project.description || `Live digital experience at ${project.host}.`}
          </p>
        </div>

        <div
          className="mt-6 pt-4 border-t flex items-center justify-between text-xs opacity-80"
          style={{ borderColor: isLightCard ? "rgba(11,15,22,0.1)" : "rgba(255,255,255,0.1)" }}
        >
          <span className="truncate font-medium">{project.host}</span>
          <span className="flex items-center gap-1.5 shrink-0">
            <span
              className="h-3 w-3 rounded-full ring-1 ring-white/25"
              style={{ backgroundColor: project.themePrimary }}
            />
            <span
              className="h-3 w-3 rounded-full ring-1 ring-white/25"
              style={{ backgroundColor: project.themeSecondary }}
            />
          </span>
        </div>
      </div>
    </a>
  );
}
