/**
 * Typed site settings. Each key is stored as JSON in the SiteSetting table.
 * Defaults are used when a key is missing; stored values are merged over defaults.
 * Pure module (no server-only imports) so seed scripts can reuse it.
 */
import { z } from "zod";

const link = z.object({ label: z.string().max(80), href: z.string().max(255) });

export const settingsSchemas = {
  general: z.object({
    companyName: z.string().max(80),
    legalName: z.string().max(120),
    tagline: z.string().max(120),
    description: z.string().max(400),
    email: z.string().email(),
    emailSubject: z.string().max(120),
    whatsappNumber: z.string().regex(/^\d{8,15}$/, "Digits only, international format, e.g. 923334124394"),
    phoneDisplay: z.string().max(40),
    foundedYear: z.string().max(10),
    serviceArea: z.string().max(200),
    social: z.object({
      linkedin: z.string().max(255),
      x: z.string().max(255),
      instagram: z.string().max(255),
      facebook: z.string().max(255),
      github: z.string().max(255),
    }),
  }),
  home: z.object({
    heroEyebrow: z.string().max(120),
    heroHeadline: z.string().max(160),
    heroHighlight: z.string().max(80),
    heroSubheadline: z.string().max(400),
    heroPrimaryCta: link,
    heroSecondaryCta: link,
    heroHint: z.string().max(120),
    expertiseEyebrow: z.string().max(80),
    expertiseHeading: z.string().max(160),
    expertiseIntro: z.string().max(400),
    servicesEyebrow: z.string().max(80),
    servicesHeading: z.string().max(160),
    servicesIntro: z.string().max(400),
    approachEyebrow: z.string().max(80),
    approachHeading: z.string().max(160),
    approachSteps: z.array(z.object({ title: z.string().max(80), body: z.string().max(300) })).max(6),
    projectsEyebrow: z.string().max(80),
    projectsHeading: z.string().max(160),
    projectsIntro: z.string().max(400),
    reviewsEyebrow: z.string().max(80),
    reviewsHeading: z.string().max(160),
    insightsEyebrow: z.string().max(80),
    insightsHeading: z.string().max(160),
  }),
  about: z.object({
    heading: z.string().max(160),
    intro: z.string().max(600),
    story: z.string().max(3000),
    mission: z.string().max(600),
    markets: z.string().max(600),
    values: z.array(z.object({ title: z.string().max(80), body: z.string().max(300) })).max(8),
    founderName: z.string().max(120),
    founderRole: z.string().max(120),
    founderEducation: z.string().max(200),
    founderBio: z.string().max(1500),
  }),
  cta: z.object({
    heading: z.string().max(120),
    text: z.string().max(300),
    primary: link,
    secondary: link,
  }),
  seo: z.object({
    defaultTitle: z.string().max(120),
    titleTemplate: z.string().max(60),
    defaultDescription: z.string().max(320),
    ogImage: z.string().max(512),
    twitterHandle: z.string().max(40),
    allowIndexing: z.boolean(),
  }),
  form: z.object({
    currency: z.string().length(3),
    budgetOptions: z.array(z.string().min(1).max(60)).min(1).max(12),
    successMessage: z.string().max(400),
  }),
  email: z.object({
    fromName: z.string().max(80),
    fromEmail: z.string().max(191),
    adminRecipient: z.string().max(191),
    replyTo: z.string().max(191),
  }),
  analytics: z.object({
    enabled: z.boolean(),
    requireConsent: z.boolean(),
  }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type Settings<K extends SettingsKey> = z.infer<(typeof settingsSchemas)[K]>;

export const settingsDefaults: { [K in SettingsKey]: Settings<K> } = {
  general: {
    companyName: "Hammad Saif Corp.",
    legalName: "Hammad Saif Corp.",
    tagline: "Engineered for Momentum.",
    description:
      "Hammad Saif Corp. designs, develops and automates digital products for ambitious businesses across Australia and Europe.",
    email: "support@hammadsaif.tech",
    emailSubject: "Project inquiry — Hammad Saif Corp.",
    whatsappNumber: "923334124394",
    phoneDisplay: "+92 333 412 4394",
    foundedYear: "2025",
    serviceArea: "Working remotely with clients in Australia, Europe and worldwide",
    social: { linkedin: "", x: "", instagram: "", facebook: "", github: "" },
  },
  home: {
    heroEyebrow: "Hammad Saif Corp. — Digital engineering studio",
    heroHeadline: "Engineering Digital Experiences That",
    heroHighlight: "Move Businesses Forward.",
    heroSubheadline:
      "We design, develop, and automate digital solutions that help ambitious businesses operate smarter, scale faster, and compete globally.",
    heroPrimaryCta: { label: "Explore Our Services", href: "/services" },
    heroSecondaryCta: { label: "Start a Project", href: "/contact#inquiry" },
    heroHint: "Hover the object · drag to rotate · scroll to spin",
    expertiseEyebrow: "Expertise",
    expertiseHeading: "The platforms we build on, and the systems we connect.",
    expertiseIntro:
      "We pick tools for the job, not the other way around — from managed CMS platforms to fully custom, database-driven applications.",
    servicesEyebrow: "Services",
    servicesHeading: "Everything a modern business needs to operate online.",
    servicesIntro:
      "Strategy, design, engineering, search visibility and automation — delivered by one accountable team.",
    approachEyebrow: "Approach",
    approachHeading: "A deliberate process, built for clarity.",
    approachSteps: [
      { title: "Discover", body: "We map your goals, users and constraints before a single pixel is designed." },
      { title: "Design", body: "Interfaces and system architecture are shaped together, so ideas stay buildable." },
      { title: "Engineer", body: "Clean, tested, performance-minded code — shipped in reviewable increments." },
      { title: "Evolve", body: "Measurement, maintenance and automation keep the product improving after launch." },
    ],
    projectsEyebrow: "Our Projects",
    projectsHeading: "Live work, on the open web.",
    projectsIntro: "Each card links to the real, live website. Branding is pulled directly from the project itself.",
    reviewsEyebrow: "Client words",
    reviewsHeading: "What working with us feels like.",
    insightsEyebrow: "Insights",
    insightsHeading: "Notes on building, ranking and automating.",
  },
  about: {
    heading: "A young studio with an engineering mindset.",
    intro:
      "Hammad Saif Corp. was founded in early 2025 to help businesses build digital products that are fast, dependable and genuinely useful.",
    story:
      "We started Hammad Saif Corp. with a simple conviction: most businesses don't need more software — they need better-built software. Websites that load instantly and rank. Automations that quietly remove hours of manual work. Applications that are designed around how a team actually operates.\n\nWe work remotely with an international focus, primarily serving businesses in Australia and Europe. Our work spans software and web development, digital transformation, search engine optimisation and business process automation.",
    mission:
      "To give ambitious businesses engineering quality usually reserved for much larger organisations — with clear communication and honest timelines.",
    markets:
      "Our primary markets are Australia and Europe. We plan around your time zone, communicate in clear written English, and document everything we build.",
    values: [
      { title: "Craft over volume", body: "We take on fewer projects so each one gets senior attention." },
      { title: "Honest by default", body: "Realistic estimates, transparent pricing, and no inflated promises." },
      { title: "Built to last", body: "Maintainable code and documentation that your next developer will thank you for." },
      { title: "Measured results", body: "Performance, rankings and conversions are tracked, not assumed." },
    ],
    founderName: "Hammad Saif",
    founderRole: "CEO & Software Developer",
    founderEducation: "PUCIT, Lahore",
    founderBio:
      "Hammad leads engineering and client delivery at Hammad Saif Corp. He works hands-on across full-stack development, automation and technical SEO, and keeps every project grounded in clean architecture and clear communication.",
  },
  cta: {
    heading: "Have a Project in Mind?",
    text: "Let's turn your next idea into a powerful digital solution.",
    primary: { label: "Start Your Project", href: "#inquiry" },
    secondary: { label: "Book Your SEO Availability Now", href: "/contact?service=search-engine-optimization#inquiry" },
  },
  seo: {
    defaultTitle: "Hammad Saif Corp. — Web Development, SEO & Automation",
    titleTemplate: "%s | Hammad Saif Corp.",
    defaultDescription:
      "Hammad Saif Corp. designs and engineers high-performance websites, custom web applications, SEO and business automation for companies in Australia and Europe.",
    ogImage: "",
    twitterHandle: "",
    allowIndexing: true,
  },
  form: {
    currency: "USD",
    budgetOptions: ["$500+", "$500–$1,000", "$1,000–$2,000", "$2,000–$4,000", "$4,000+"],
    successMessage:
      "Thank you — your inquiry has been received. A confirmation is on its way to your inbox, and we'll respond within one business day.",
  },
  email: {
    fromName: "Hammad Saif Corp.",
    fromEmail: "info@hammadsaif.tech",
    adminRecipient: "",
    replyTo: "support@hammadsaif.tech",
  },
  analytics: {
    enabled: true,
    requireConsent: true,
  },
};
