"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FooterLink, NavigationItem, Page } from "@prisma/client";
import type { Settings } from "@/lib/settings-schema";
import RichTextEditor from "@/components/admin/RichTextEditor";
import {
  deleteFooterLinkAction,
  deleteNavItemAction,
  saveFooterLinkAction,
  saveLegalPageAction,
  saveNavItemAction,
  saveSettingsSectionAction,
} from "./actions";

type Tab = "general" | "home" | "about" | "cta" | "seo" | "navigation" | "legal";

export default function ContentClient(props: {
  general: Settings<"general">;
  home: Settings<"home">;
  about: Settings<"about">;
  cta: Settings<"cta">;
  seo: Settings<"seo">;
  navItems: NavigationItem[];
  footerLinks: FooterLink[];
  legalPages: Page[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("general");
  const [general, setGeneral] = useState(props.general);
  const [home, setHome] = useState(props.home);
  const [about, setAbout] = useState(props.about);
  const [cta, setCta] = useState(props.cta);
  const [seo, setSeo] = useState(props.seo);

  const [navLabel, setNavLabel] = useState("");
  const [navHref, setNavHref] = useState("");
  const [footGroup, setFootGroup] = useState("Company");
  const [footLabel, setFootLabel] = useState("");
  const [footHref, setFootHref] = useState("");

  const [activeLegalSlug, setActiveLegalSlug] = useState(props.legalPages[0]?.slug ?? "privacy-policy");
  const activeLegal = props.legalPages.find((p) => p.slug === activeLegalSlug);
  const [legalTitle, setLegalTitle] = useState(activeLegal?.title ?? "Privacy Policy");
  const [legalContent, setLegalContent] = useState(activeLegal?.content ?? "");

  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const field = "w-full rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-sm text-silver";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold">CMS</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Website Content Management</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["general", "General & Contact"],
            ["home", "Homepage"],
            ["about", "About & Founder"],
            ["cta", "CTA Banner"],
            ["seo", "SEO Defaults"],
            ["navigation", "Navigation & Footer"],
            ["legal", "Legal Pages"],
          ] as Array<[Tab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              setMsg(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs border transition cursor-pointer ${
              tab === k ? "border-gold bg-gold/15 text-gold font-medium" : "border-white/12 text-steel hover:text-silver"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold">{msg}</div>}

      {tab === "general" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveSettingsSectionAction("general", general);
              setMsg(r.ok ? "General settings saved." : r.error ?? "Error");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Company Name</label>
              <input value={general.companyName} onChange={(e) => setGeneral({ ...general, companyName: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Legal / Full Name</label>
              <input value={general.legalName} onChange={(e) => setGeneral({ ...general, legalName: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Brand Tagline</label>
              <input value={general.tagline} onChange={(e) => setGeneral({ ...general, tagline: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Contact Email</label>
              <input value={general.email} onChange={(e) => setGeneral({ ...general, email: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">WhatsApp Number (international digits only)</label>
              <input value={general.whatsappNumber} onChange={(e) => setGeneral({ ...general, whatsappNumber: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Phone Display</label>
              <input value={general.phoneDisplay} onChange={(e) => setGeneral({ ...general, phoneDisplay: e.target.value })} className={field} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Footer Intro Description</label>
            <textarea rows={2} value={general.description} onChange={(e) => setGeneral({ ...general, description: e.target.value })} className={field} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(["linkedin", "x", "instagram", "facebook", "github"] as const).map((net) => (
              <div key={net}>
                <label className="block text-xs text-steel mb-1 capitalize">{net} URL</label>
                <input
                  value={general.social[net]}
                  onChange={(e) => setGeneral({ ...general, social: { ...general.social, [net]: e.target.value } })}
                  placeholder="https://..."
                  className={field}
                />
              </div>
            ))}
          </div>
          <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
            Save General Settings
          </button>
        </form>
      )}

      {tab === "home" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveSettingsSectionAction("home", home);
              setMsg(r.ok ? "Homepage content saved." : r.error ?? "Error");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Hero Eyebrow</label>
              <input value={home.heroEyebrow} onChange={(e) => setHome({ ...home, heroEyebrow: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">3D Interaction Hint</label>
              <input value={home.heroHint} onChange={(e) => setHome({ ...home, heroHint: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Hero Headline</label>
              <input value={home.heroHeadline} onChange={(e) => setHome({ ...home, heroHeadline: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Hero Gold Highlight</label>
              <input value={home.heroHighlight} onChange={(e) => setHome({ ...home, heroHighlight: e.target.value })} className={field} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Hero Supporting Paragraph</label>
            <textarea rows={2} value={home.heroSubheadline} onChange={(e) => setHome({ ...home, heroSubheadline: e.target.value })} className={field} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-steel mb-1">Services Section Heading</label>
              <input value={home.servicesHeading} onChange={(e) => setHome({ ...home, servicesHeading: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Projects Section Heading</label>
              <input value={home.projectsHeading} onChange={(e) => setHome({ ...home, projectsHeading: e.target.value })} className={field} />
            </div>
          </div>
          <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
            Save Homepage Content
          </button>
        </form>
      )}

      {tab === "about" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveSettingsSectionAction("about", about);
              setMsg(r.ok ? "About & Founder profile saved." : r.error ?? "Error");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4"
        >
          <div>
            <label className="block text-xs text-steel mb-1">Page Heading</label>
            <input value={about.heading} onChange={(e) => setAbout({ ...about, heading: e.target.value })} className={field} />
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Intro</label>
            <textarea rows={2} value={about.intro} onChange={(e) => setAbout({ ...about, intro: e.target.value })} className={field} />
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Company Story</label>
            <textarea rows={5} value={about.story} onChange={(e) => setAbout({ ...about, story: e.target.value })} className={field} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div>
              <label className="block text-xs text-steel mb-1">Founder / CEO Name</label>
              <input value={about.founderName} onChange={(e) => setAbout({ ...about, founderName: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Role</label>
              <input value={about.founderRole} onChange={(e) => setAbout({ ...about, founderRole: e.target.value })} className={field} />
            </div>
            <div>
              <label className="block text-xs text-steel mb-1">Education</label>
              <input value={about.founderEducation} onChange={(e) => setAbout({ ...about, founderEducation: e.target.value })} className={field} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-steel mb-1">Founder Bio</label>
            <textarea rows={3} value={about.founderBio} onChange={(e) => setAbout({ ...about, founderBio: e.target.value })} className={field} />
          </div>
          <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
            Save About Page
          </button>
        </form>
      )}

      {tab === "cta" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveSettingsSectionAction("cta", cta);
              setMsg(r.ok ? "CTA settings saved." : r.error ?? "Error");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4"
        >
          <input value={cta.heading} onChange={(e) => setCta({ ...cta, heading: e.target.value })} placeholder="Heading" className={field} />
          <textarea rows={2} value={cta.text} onChange={(e) => setCta({ ...cta, text: e.target.value })} placeholder="Supporting text" className={field} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input value={cta.primary.label} onChange={(e) => setCta({ ...cta, primary: { ...cta.primary, label: e.target.value } })} placeholder="Primary CTA Label" className={field} />
            <input value={cta.primary.href} onChange={(e) => setCta({ ...cta, primary: { ...cta.primary, href: e.target.value } })} placeholder="Primary CTA Href" className={field} />
            <input value={cta.secondary.label} onChange={(e) => setCta({ ...cta, secondary: { ...cta.secondary, label: e.target.value } })} placeholder="Secondary CTA Label" className={field} />
            <input value={cta.secondary.href} onChange={(e) => setCta({ ...cta, secondary: { ...cta.secondary, href: e.target.value } })} placeholder="Secondary CTA Href" className={field} />
          </div>
          <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
            Save CTA Section
          </button>
        </form>
      )}

      {tab === "seo" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveSettingsSectionAction("seo", seo);
              setMsg(r.ok ? "SEO defaults saved." : r.error ?? "Error");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-6 space-y-4"
        >
          <input value={seo.defaultTitle} onChange={(e) => setSeo({ ...seo, defaultTitle: e.target.value })} placeholder="Default Title" className={field} />
          <input value={seo.titleTemplate} onChange={(e) => setSeo({ ...seo, titleTemplate: e.target.value })} placeholder="Title Template (%s | Fezzit)" className={field} />
          <textarea rows={3} value={seo.defaultDescription} onChange={(e) => setSeo({ ...seo, defaultDescription: e.target.value })} placeholder="Default Meta Description" className={field} />
          <label className="flex items-center gap-2 text-xs text-silver">
            <input type="checkbox" checked={seo.allowIndexing} onChange={(e) => setSeo({ ...seo, allowIndexing: e.target.checked })} />
            Allow search engines to index the public website
          </label>
          <button type="submit" disabled={pending} className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer">
            Save SEO Settings
          </button>
        </form>
      )}

      {tab === "navigation" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl glass-panel p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-silver">Header Navigation</h2>
            <ul className="space-y-2 text-xs">
              {props.navItems.map((n) => (
                <li key={n.id} className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span>{n.label} <span className="text-steel">({n.href})</span></span>
                  <button
                    type="button"
                    onClick={() => start(async () => { await deleteNavItemAction(n.id); router.refresh(); })}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  await saveNavItemAction({ label: navLabel, href: navHref, isVisible: true });
                  setNavLabel("");
                  setNavHref("");
                  router.refresh();
                });
              }}
              className="flex gap-2"
            >
              <input value={navLabel} onChange={(e) => setNavLabel(e.target.value)} placeholder="Label" className="w-1/3 rounded-lg bg-obsidian border border-white/12 px-3 py-1.5 text-xs text-silver" />
              <input value={navHref} onChange={(e) => setNavHref(e.target.value)} placeholder="/path" className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-1.5 text-xs text-silver" />
              <button type="submit" className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-obsidian cursor-pointer">Add</button>
            </form>
          </div>

          <div className="rounded-2xl glass-panel p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-silver">Footer Links</h2>
            <ul className="space-y-2 text-xs max-h-64 overflow-y-auto">
              {props.footerLinks.map((f) => (
                <li key={f.id} className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span><span className="text-gold">[{f.group}]</span> {f.label} <span className="text-steel">({f.href})</span></span>
                  <button
                    type="button"
                    onClick={() => start(async () => { await deleteFooterLinkAction(f.id); router.refresh(); })}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  await saveFooterLinkAction({ group: footGroup, label: footLabel, href: footHref });
                  setFootLabel("");
                  setFootHref("");
                  router.refresh();
                });
              }}
              className="grid grid-cols-3 gap-2"
            >
              <input value={footGroup} onChange={(e) => setFootGroup(e.target.value)} placeholder="Group" className="rounded-lg bg-obsidian border border-white/12 px-2.5 py-1.5 text-xs text-silver" />
              <input value={footLabel} onChange={(e) => setFootLabel(e.target.value)} placeholder="Label" className="rounded-lg bg-obsidian border border-white/12 px-2.5 py-1.5 text-xs text-silver" />
              <div className="flex gap-1">
                <input value={footHref} onChange={(e) => setFootHref(e.target.value)} placeholder="/path" className="w-full rounded-lg bg-obsidian border border-white/12 px-2.5 py-1.5 text-xs text-silver" />
                <button type="submit" className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-obsidian cursor-pointer">+</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === "legal" && (
        <div className="rounded-2xl glass-panel p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {props.legalPages.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  setActiveLegalSlug(p.slug);
                  setLegalTitle(p.title);
                  setLegalContent(p.content);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs border cursor-pointer ${
                  activeLegalSlug === p.slug ? "border-gold bg-gold/15 text-gold" : "border-white/12 text-steel"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
          <input value={legalTitle} onChange={(e) => setLegalTitle(e.target.value)} className={field} />
          <RichTextEditor value={legalContent} onChange={setLegalContent} />
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await saveLegalPageAction(activeLegalSlug, legalTitle, legalContent);
                setMsg("Legal page updated.");
                router.refresh();
              })
            }
            className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian cursor-pointer"
          >
            Save Legal Page
          </button>
        </div>
      )}
    </div>
  );
}
