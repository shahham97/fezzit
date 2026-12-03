"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/console/login/actions";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/services", label: "Services" },
  { href: "/projects", label: "Projects" },
  { href: "/forms", label: "Forms & Submissions" },
  { href: "/leads", label: "Leads" },
  { href: "/blog", label: "Blog CMS" },
  { href: "/reviews", label: "Reviews" },
  { href: "/technologies", label: "Technologies" },
  { href: "/content", label: "Website Content" },
  { href: "/email", label: "Email & Resend" },
  { href: "/account", label: "Security" },
];

export default function AdminShell({
  admin,
  publicSiteUrl,
  children,
}: {
  admin: { name: string; email: string; role: string };
  publicSiteUrl: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Strip internal /console prefix if Next exposes it during client navigation
  const cleanPath = pathname.startsWith("/console") ? pathname.slice("/console".length) || "/" : pathname;

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/[0.08]">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/fezzit-logo-dark.svg" alt="Fezzit" className="h-6 w-auto" />
          <span className="rounded bg-gold/15 border border-gold/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
            Admin
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV.map((item) => {
          const active = item.href === "/" ? cleanPath === "/" : cleanPath.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-gold/15 text-gold font-medium border border-gold/25"
                  : "text-silver/80 hover:text-silver hover:bg-white/[0.04]"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.08] p-4 space-y-3 text-xs">
        <div>
          <p className="font-medium text-silver truncate">{admin.name}</p>
          <p className="text-steel truncate">{admin.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center rounded-lg border border-white/12 py-1.5 text-silver/85 hover:border-gold/40 transition"
          >
            Public site ↗
          </a>
          <form action={logoutAction} className="flex-1">
            <button
              type="submit"
              className="w-full rounded-lg border border-red-400/25 py-1.5 text-red-300 hover:bg-red-950/40 transition cursor-pointer"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-obsidian text-silver">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/[0.08] bg-[#0b0e15] sticky top-0 h-screen">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0b0e15] border-r border-white/[0.08] h-full">{sidebar}</div>
          <button
            type="button"
            aria-label="Close sidebar"
            className="flex-1 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 border-b border-white/[0.08] bg-[#0b0e15] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-white/12 px-3 py-1.5 text-xs text-silver"
          >
            Menu
          </button>
          <span className="text-xs font-medium text-gold uppercase tracking-widest">Fezzit Admin</span>
        </header>
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
