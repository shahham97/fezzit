"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export type NavItem = { id: string; label: string; href: string; openInNewTab: boolean };

export default function SiteHeader({ items, companyName }: { items: NavItem[]; companyName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-obsidian/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center shrink-0" aria-label={companyName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hs-logo-dark.svg" alt={companyName} width={32} height={36} className="h-9 w-auto" />
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm">
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.id}
                href={item.href}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                className={`transition-colors ${active ? "text-gold font-medium" : "text-silver/80 hover:text-silver"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/contact#inquiry"
            className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-semibold tracking-wide text-obsidian hover:opacity-90 transition"
          >
            Start a Project
            <span aria-hidden>→</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle navigation menu"
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/10 text-silver"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/[0.07] bg-obsidian/95 px-5 py-4 space-y-2">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-sm text-silver/90 hover:text-gold transition"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/contact#inquiry"
            onClick={() => setOpen(false)}
            className="mt-2 block w-full text-center rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-obsidian"
          >
            Start a Project
          </Link>
        </div>
      )}
    </header>
  );
}
