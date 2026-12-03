"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ObsidianCoreCanvas = dynamic(() => import("./ObsidianCoreCanvas"), {
  ssr: false,
  loading: () => <StaticFallback hint="Loading interactive 3D core..." />,
});

function StaticFallback({ hint }: { hint: string }) {
  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      <div className="relative w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] lg:w-[460px] lg:h-[460px] rounded-full overflow-hidden border border-white/10 bg-obsidian flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/hero-object.jpg"
          alt="Hammad Saif Corp. obsidian geometric core"
          className="w-full h-full object-cover scale-110"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(circle, transparent 52%, #090B10 92%)" }}
        />
      </div>
      <p className="mt-4 text-[11px] tracking-wide text-steel">{hint}</p>
    </div>
  );
}

export default function Hero3DWrapper({ hint }: { hint: string }) {
  const [canRender3D, setCanRender3D] = useState<boolean | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCanRender3D(false);
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      setCanRender3D(Boolean(gl));
    } catch {
      setCanRender3D(false);
    }
  }, []);

  if (canRender3D === false) {
    return <StaticFallback hint="Reduced-motion visual mode" />;
  }
  if (canRender3D === null) {
    return <StaticFallback hint={hint} />;
  }
  return <ObsidianCoreCanvas hint={hint} />;
}
