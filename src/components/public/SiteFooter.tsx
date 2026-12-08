import Link from "next/link";
import type { FooterLink } from "@prisma/client";
import type { Settings } from "@/lib/settings-schema";

export default function SiteFooter({
  general,
  links,
}: {
  general: Settings<"general">;
  links: FooterLink[];
}) {
  const groups = Array.from(new Set(links.map((l) => l.group)));
  const mailto = `mailto:${general.email}?subject=${encodeURIComponent(general.emailSubject)}`;
  const waHref = `https://wa.me/${general.whatsappNumber}`;
  const socials = Object.entries(general.social).filter(([, url]) => Boolean(url));

  return (
    <footer className="border-t border-white/[0.08] bg-[#07090d]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-4 space-y-4">
            <Link href="/" className="inline-block" aria-label={general.legalName}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/hs-logo-dark.svg" alt={general.legalName} width={35} height={40} loading="lazy" className="h-10 w-auto" />
            </Link>
            <p className="text-sm text-steel leading-relaxed max-w-sm">{general.description}</p>
            <p className="text-xs text-steel/80">{general.serviceArea}</p>

            <div className="pt-2 space-y-1.5 text-sm">
              <div>
                <a href={mailto} className="text-silver hover:text-gold transition-colors">
                  {general.email}
                </a>
              </div>
              <div>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-steel hover:text-gold transition-colors"
                >
                  WhatsApp: {general.phoneDisplay}
                </a>
              </div>
            </div>

            {socials.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-3">
                {socials.map(([name, url]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs uppercase tracking-wider text-steel hover:text-gold transition-colors"
                  >
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {groups.map((group) => (
              <div key={group}>
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold mb-4">{group}</h3>
                <ul className="space-y-2.5 text-sm">
                  {links
                    .filter((l) => l.group === group)
                    .map((link) => (
                      <li key={link.id}>
                        <Link
                          href={link.href}
                          target={link.openInNewTab ? "_blank" : undefined}
                          rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                          className="text-steel hover:text-silver transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-steel">
          <p>
            © {new Date().getFullYear()} {general.legalName}. All rights reserved.
          </p>
          <p className="text-steel/80">{general.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
