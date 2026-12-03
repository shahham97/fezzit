import Link from "next/link";
import { db } from "@/lib/db";
import { pctChange } from "@/lib/utils";
import DashboardCharts from "./DashboardCharts";

export const dynamic = "force-dynamic";

function DeltaBadge({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-[11px] text-steel">New</span>;
  const up = pct >= 0;
  return (
    <span
      className={`text-[11px] font-medium ${up ? "text-emerald-400" : "text-red-400"}`}
    >
      {up ? "+" : ""}
      {pct.toFixed(1)}% vs prev 30d
    </span>
  );
}

export default async function AdminDashboardPage() {
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 864e5);
  const d60 = new Date(now.getTime() - 60 * 864e5);
  const d180 = new Date(now.getTime() - 180 * 864e5);

  const [
    sessionsCurr,
    sessionsPrev,
    pageViewsCurr,
    pageViewsPrev,
    inquiriesCurr,
    inquiriesPrev,
    newLeads,
    qualifiedLeads,
    publishedServices,
    publishedProjects,
    publishedPosts,
    recentSessions,
    recentSubmissions,
    topPagesRaw,
    topServicesRaw,
  ] = await Promise.all([
    db.analyticsSession.findMany({ where: { startedAt: { gte: d30 } }, select: { visitorId: true } }),
    db.analyticsSession.findMany({ where: { startedAt: { gte: d60, lt: d30 } }, select: { visitorId: true } }),
    db.analyticsEvent.count({ where: { type: "pageview", createdAt: { gte: d30 } } }),
    db.analyticsEvent.count({ where: { type: "pageview", createdAt: { gte: d60, lt: d30 } } }),
    db.formSubmission.count({ where: { createdAt: { gte: d30 } } }),
    db.formSubmission.count({ where: { createdAt: { gte: d60, lt: d30 } } }),
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.count({ where: { status: { in: ["QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON"] } } }),
    db.service.count({ where: { status: "PUBLISHED", deletedAt: null } }),
    db.project.count({ where: { status: "PUBLISHED", deletedAt: null } }),
    db.blogPost.count({ where: { status: "PUBLISHED", deletedAt: null } }),
    db.analyticsSession.findMany({ where: { startedAt: { gte: d180 } }, select: { startedAt: true } }),
    db.formSubmission.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 14 * 864e5) } },
      select: { createdAt: true },
    }),
    db.analyticsEvent.groupBy({
      by: ["path"],
      where: { type: "pageview", createdAt: { gte: d30 } },
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      take: 6,
    }),
    db.formSubmission.groupBy({
      by: ["serviceName"],
      where: { serviceName: { not: null } },
      _count: { serviceName: true },
      orderBy: { _count: { serviceName: "desc" } },
      take: 6,
    }),
  ]);

  const totalVisitorsCurr = sessionsCurr.length;
  const totalVisitorsPrev = sessionsPrev.length;
  const uniqueCurr = new Set(sessionsCurr.map((s) => s.visitorId)).size;
  const uniquePrev = new Set(sessionsPrev.map((s) => s.visitorId)).size;
  const convCurr = uniqueCurr > 0 ? (inquiriesCurr / uniqueCurr) * 100 : 0;
  const convPrev = uniquePrev > 0 ? (inquiriesPrev / uniquePrev) * 100 : 0;

  // Build daily (14d), weekly (8w), monthly (6m) visitor buckets & daily leads (14d)
  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const dailyMap = new Map<string, number>();
  const leadDayMap = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const k = dayKey(new Date(now.getTime() - i * 864e5));
    dailyMap.set(k, 0);
    leadDayMap.set(k, 0);
  }
  for (const s of recentSessions) {
    const k = dayKey(s.startedAt);
    if (dailyMap.has(k)) dailyMap.set(k, (dailyMap.get(k) ?? 0) + 1);
  }
  for (const sub of recentSubmissions) {
    const k = dayKey(sub.createdAt);
    if (leadDayMap.has(k)) leadDayMap.set(k, (leadDayMap.get(k) ?? 0) + 1);
  }

  const dailyVisitors = Array.from(dailyMap.entries()).map(([k, value]) => ({ label: k.slice(5), value }));
  const dailyLeads = Array.from(leadDayMap.entries()).map(([k, value]) => ({ label: k.slice(5), value }));

  const weeklyVisitors = Array.from({ length: 8 }, (_, idx) => {
    const end = now.getTime() - (7 - idx) * 7 * 864e5;
    const start = end - 7 * 864e5;
    const count = recentSessions.filter((s) => s.startedAt.getTime() >= start && s.startedAt.getTime() < end).length;
    return { label: `W-${7 - idx || "Now"}`, value: count };
  });

  const monthlyVisitors = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    const label = d.toLocaleString("en-US", { month: "short" });
    const count = recentSessions.filter(
      (s) => s.startedAt.getFullYear() === d.getFullYear() && s.startedAt.getMonth() === d.getMonth(),
    ).length;
    return { label, value: count };
  });

  const metrics = [
    { label: "Total Visitors (30d)", value: totalVisitorsCurr, delta: pctChange(totalVisitorsCurr, totalVisitorsPrev) },
    { label: "Unique Visitors (30d)", value: uniqueCurr, delta: pctChange(uniqueCurr, uniquePrev) },
    { label: "Total Page Views (30d)", value: pageViewsCurr, delta: pctChange(pageViewsCurr, pageViewsPrev) },
    { label: "Total Inquiries (30d)", value: inquiriesCurr, delta: pctChange(inquiriesCurr, inquiriesPrev) },
    { label: "New Leads", value: newLeads, delta: null },
    { label: "Qualified Pipeline", value: qualifiedLeads, delta: null },
    { label: "Conversion Rate", value: `${convCurr.toFixed(1)}%`, delta: pctChange(convCurr, convPrev) },
    { label: "Published Content", value: `${publishedServices}S · ${publishedProjects}P · ${publishedPosts}B`, delta: null },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Overview</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-silver">Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/projects" className="rounded-lg bg-gold px-3.5 py-2 font-semibold text-obsidian hover:opacity-90">
            + Import Project URL
          </Link>
          <Link href="/services" className="rounded-lg border border-white/15 px-3.5 py-2 text-silver hover:border-gold/50">
            Manage Services
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl glass-panel p-5 space-y-2">
            <p className="text-xs text-steel">{m.label}</p>
            <p className="font-display text-2xl font-semibold text-silver">{m.value}</p>
            {m.delta !== null && <DeltaBadge pct={m.delta} />}
          </div>
        ))}
      </div>

      {/* Charts */}
      <DashboardCharts
        dailyVisitors={dailyVisitors}
        weeklyVisitors={weeklyVisitors}
        monthlyVisitors={monthlyVisitors}
        dailyLeads={dailyLeads}
      />

      {/* Top pages & Most requested services */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl glass-panel p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-silver">Most Visited Pages (30d)</h2>
          {topPagesRaw.length === 0 ? (
            <p className="text-xs text-steel">No page views recorded yet.</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {topPagesRaw.map((p) => (
                <li key={p.path} className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span className="text-silver/90 truncate">{p.path}</span>
                  <span className="text-xs font-mono text-gold">{p._count.path}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl glass-panel p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-silver">Most Requested Services</h2>
          {topServicesRaw.length === 0 ? (
            <p className="text-xs text-steel">No service inquiries recorded yet.</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {topServicesRaw.map((s) => (
                <li key={s.serviceName ?? "unknown"} className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span className="text-silver/90 truncate">{s.serviceName}</span>
                  <span className="text-xs font-mono text-gold">{s._count.serviceName}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
