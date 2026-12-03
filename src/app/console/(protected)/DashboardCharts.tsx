"use client";

import { useState } from "react";

type SeriesPoint = { label: string; value: number };

function BarChart({ data, color = "#C6A875" }: { data: SeriesPoint[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="h-44 flex items-end gap-1 pt-4">
      {data.map((d, idx) => {
        const pct = Math.round((d.value / max) * 100);
        const showLabel = data.length <= 8 || idx % 2 === 0 || idx === data.length - 1;
        return (
          <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0 group">
            <div className="w-full h-32 flex items-end justify-center">
              <div
                title={`${d.label}: ${d.value}`}
                className="w-full max-w-[26px] rounded-t transition-all duration-300 group-hover:opacity-100 opacity-85"
                style={{ height: `${Math.max(4, pct)}%`, backgroundColor: d.value === 0 ? "rgba(255,255,255,0.08)" : color }}
              />
            </div>
            <span className="text-[9px] text-steel whitespace-nowrap h-3">
              {showLabel ? d.label : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function DashboardCharts({
  dailyVisitors,
  weeklyVisitors,
  monthlyVisitors,
  dailyLeads,
}: {
  dailyVisitors: SeriesPoint[];
  weeklyVisitors: SeriesPoint[];
  monthlyVisitors: SeriesPoint[];
  dailyLeads: SeriesPoint[];
}) {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("daily");
  const activeSeries =
    range === "daily" ? dailyVisitors : range === "weekly" ? weeklyVisitors : monthlyVisitors;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-silver">Website Visitors</h2>
            <p className="text-xs text-steel">Recorded first-party sessions</p>
          </div>
          <div className="flex rounded-lg border border-white/10 p-0.5 text-xs">
            {(["daily", "weekly", "monthly"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded-md capitalize transition cursor-pointer ${
                  range === r ? "bg-gold text-obsidian font-semibold" : "text-steel hover:text-silver"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <BarChart data={activeSeries} color="#C6A875" />
      </div>

      <div className="rounded-2xl glass-panel p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-silver">Leads &amp; Inquiries (14 days)</h2>
          <p className="text-xs text-steel">Daily form submissions recorded in the database</p>
        </div>
        <BarChart data={dailyLeads} color="#788C9B" />
      </div>
    </div>
  );
}
