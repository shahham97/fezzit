/**
 * Structured domain-specific blueprints that enrich every Service Detail page
 * with 9–10 tailored sections (challenges, capabilities, process, tech stack,
 * ideal clients, engineering standards, and service-specific FAQs).
 */

export type ServiceBlueprint = {
  challenges: Array<{ title: string; body: string }>;
  capabilities: Array<{ title: string; body: string }>;
  process: Array<{ step: string; title: string; body: string }>;
  stack: string[];
  audiences: Array<{ title: string; body: string }>;
  standards: Array<{ title: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
};

type DomainKey = "ai" | "ecommerce" | "cms" | "software" | "design" | "seo" | "automation" | "support" | "web";

function detectDomain(slug: string, categorySlug?: string | null): DomainKey {
  const s = `${slug} ${categorySlug ?? ""}`.toLowerCase();
  if (/ai-|chatbot|llm|voice-agent|intelligent/.test(s)) return "ai";
  if (/shopify|e-commerce|ecommerce|store/.test(s)) return "ecommerce";
  if (/wordpress|elementor|webflow|migration/.test(s)) return "cms";
  if (/custom-web|mobile|api-integration|software/.test(s)) return "software";
  if (/ui-ux|design/.test(s) && !/website-design/.test(s)) return "design";
  if (/seo|performance|search/.test(s)) return "seo";
  if (/gohighlevel|crm|workflow|n8n|zapier|make-com|automation/.test(s)) return "automation";
  if (/maintenance|management|support/.test(s)) return "support";
  return "web";
}

const BLUEPRINTS: Record<DomainKey, (name: string) => ServiceBlueprint> = {
  ai: (name) => ({
    challenges: [
      { title: "Slow response times costing leads", body: "Prospects leave when inquiries wait hours for a reply — especially across Australian and European time zones." },
      { title: "Generic bots that hallucinate", body: "Off-the-shelf widgets give inaccurate answers because they aren't grounded in your real documentation or guardrails." },
      { title: "Disconnected AI tools", body: "Standalone AI scripts that don't write back to your CRM, calendar, or ticketing system still leave manual work behind." },
      { title: "Unpredictable API costs & data privacy", body: "Unbounded prompts and poor architecture inflate token bills and expose sensitive client data." },
    ],
    capabilities: [
      { title: "Knowledge-Grounded RAG", body: "Answers drawn strictly from your verified docs, pricing rules, and service pages with citations." },
      { title: "Multi-Channel Deployment", body: "Seamless presence across website chat, WhatsApp, email triage, and CRM pipelines." },
      { title: "Tool Calling & Booking", body: "Structured actions to qualify leads, check availability, create CRM deals, and escalate to humans." },
      { title: "Guardrails & Evaluation", body: "Prompt-injection defences, strict output schemas, and automated accuracy test suites." },
      { title: "Token & Latency Optimisation", body: "Smart model routing, semantic caching, and streaming UX for sub-second perceived responses." },
      { title: "Analytics & Conversation Logs", body: "Full visibility into user intent, resolution rates, and conversion attribution." },
    ],
    process: [
      { step: "01", title: "Use-Case & Data Audit", body: "Map high-ROI workflows, assemble clean knowledge sources, and define strict safety boundaries." },
      { step: "02", title: "Architecture & Prototyping", body: "Select optimal models (OpenAI, Gemini, Claude), design tool schemas, and test on real scenarios." },
      { step: "03", title: "Integration & Guardrails", body: "Connect to your website, CRM, GoHighLevel or n8n pipelines with rate limits and fallback paths." },
      { step: "04", title: "Launch & Continuous Tuning", body: "Monitor real transcripts, refine prompts, and expand capabilities based on measured conversions." },
    ],
    stack: ["OpenAI API", "Google Gemini", "Anthropic Claude", "n8n AI Agents", "RAG & Vector Search", "GoHighLevel", "Next.js & TypeScript", "Webhooks & REST APIs"],
    audiences: [
      { title: "Service Businesses & Agencies", body: "Teams wanting 24/7 lead qualification and instant appointment booking without adding headcount." },
      { title: "E-Commerce & SaaS Brands", body: "Companies looking to deflect repetitive support tickets while increasing product-guided conversions." },
      { title: "Operations-Heavy Teams", body: "Organisations processing high volumes of briefs, invoices, emails, or CRM records every week." },
    ],
    standards: [
      { title: "Privacy-First Data Handling", body: "Zero-retention API configurations and strict PII minimisation aligned with GDPR & Australian Privacy Principles." },
      { title: "Human Escalation Always Ready", body: "Clear handoff triggers ensure complex or high-value conversations reach your team immediately." },
      { title: "Rate-Limited & Cost-Capped", body: "Hard token budgets, per-IP throttling, and abuse protection built into every endpoint." },
      { title: "Full Ownership & Documentation", body: "You own your prompts, workflows, and code with clear runbooks for your internal team." },
    ],
    faqs: [
      { q: `How do you prevent hallucinations in ${name}?`, a: "We ground responses in your verified knowledge base using retrieval-augmented generation (RAG), enforce strict system instructions, and configure graceful fallback to a human team member whenever confidence is low." },
      { q: "Will the AI integrate with our existing CRM or website?", a: "Yes. We connect directly with GoHighLevel, HubSpot, Salesforce, custom databases, WhatsApp, and web forms via secure APIs and webhooks." },
      { q: "How long does a typical AI implementation take?", a: "Focused chatbots and workflow automations typically launch in 2–3 weeks, while multi-step custom AI integrations take 4–6 weeks with weekly milestone demos." },
      { q: "Who owns the code, workflows, and API accounts?", a: "You retain 100% ownership of all custom code, prompts, workflows, and underlying provider accounts." },
    ],
  }),

  ecommerce: (name) => ({
    challenges: [
      { title: "High cart abandonment", body: "Cluttered product pages, slow mobile loads, and friction at checkout silently drain ad spend." },
      { title: "Generic theme lookalikes", body: "Unmodified templates fail to communicate brand authority or justify premium product pricing." },
      { title: "Bloated third-party apps", body: "Too many overlapping scripts tank Core Web Vitals and break layouts during sales spikes." },
      { title: "Manual inventory & order admin", body: "Disconnected ERP, shipping, and email tools create fulfilment delays and costly errors." },
    ],
    capabilities: [
      { title: "Custom Storefront Design", body: "Brand-distinctive Online Store 2.0 or WooCommerce themes engineered for mobile-first conversion." },
      { title: "Product & Merchandising UX", body: "Clear variant selectors, bundles, upsells, and trust signals designed around buyer psychology." },
      { title: "Payments & Shipping Setup", body: "Multi-currency checkout, Stripe, PayPal, Apple Pay, and regional AU/EU shipping rules." },
      { title: "App & Back-Office Sync", body: "Clean integrations with Klaviyo, Xero, inventory ERPs, and fulfilment partners." },
      { title: "E-Commerce Technical SEO", body: "Structured Product schema, clean collection hierarchies, and faceted-navigation index control." },
      { title: "Speed & Conversion Tuning", body: "Lean Liquid/React code, responsive media, and analytics funnels to lift average order value." },
    ],
    process: [
      { step: "01", title: "Store & Conversion Audit", body: "Analyse your catalogue, buyer journey, competitors, and technical requirements." },
      { step: "02", title: "UI/UX & Theme Architecture", body: "Design high-converting collection, product, and cart experiences tailored to your brand." },
      { step: "03", title: "Build & System Integration", body: "Develop clean theme code, configure payments/shipping, and migrate products without losing SEO." },
      { step: "04", title: "QA, Launch & Growth", body: "End-to-end checkout testing across devices, followed by analytics and post-launch optimisation." },
    ],
    stack: ["Shopify Online Store 2.0", "Liquid & Hydrogen", "WooCommerce", "Stripe & Apple Pay", "Klaviyo", "Google Merchant Center", "Structured Product JSON-LD", "GA4 E-Commerce"],
    audiences: [
      { title: "DTC & Luxury Retail Brands", body: "Founders seeking an elevated storefront that matches the quality of their physical products." },
      { title: "Growing Multi-SKU Stores", body: "Merchants outgrowing basic themes who need faster load times and cleaner back-office automation." },
      { title: "International AU & EU Sellers", body: "Brands expanding across currencies, GST/VAT rules, and cross-border shipping zones." },
    ],
    standards: [
      { title: "Mobile-First Checkout Speed", body: "Engineered for fast Largest Contentful Paint on 4G mobile connections where most shoppers buy." },
      { title: "Zero-Downtime Migrations", body: "Complete URL redirect mapping protects existing organic rankings and backlinks." },
      { title: "Accessible & Compliant", body: "WCAG-conscious navigation, clear tax/shipping disclosures, and privacy-respecting tracking." },
      { title: "Easy Day-to-Day Merchandising", body: "Modular sections let your team launch campaigns and banners without touching code." },
    ],
    faqs: [
      { q: `Can you migrate our existing store into ${name} without losing SEO?`, a: "Yes. We map every product, collection, and blog URL with 301 redirects and verify structured data before and after cutover." },
      { q: "Will our team be able to edit pages and products ourselves?", a: "Absolutely. We build with modular theme sections and provide clear handover documentation." },
      { q: "Do you support Australian (AUD/GST) and European (EUR/GBP/VAT) setups?", a: "Yes — including multi-currency pricing, regional shipping zones, and local payment gateways." },
      { q: "Can you improve speed on an existing slow store?", a: "Yes. We audit installed apps, replace heavy scripts with lightweight native code, and optimise media delivery." },
    ],
  }),

  cms: (name) => ({
    challenges: [
      { title: "Slow, plugin-bloated websites", body: "Stacked page-builder add-ons and unoptimised assets drag down rankings and frustrate visitors." },
      { title: "Fragile layouts that break on edits", body: "Marketing teams hesitate to publish new pages when a single change breaks spacing on mobile." },
      { title: "Security & update anxiety", body: "Poorly maintained CMS installs become easy targets for malware and downtime." },
      { title: "Weak technical SEO structure", body: "Messy heading hierarchies, duplicate archives, and missing schema limit organic visibility." },
    ],
    capabilities: [
      { title: "Clean Custom Architecture", body: "Lightweight themes, global design tokens, and structured reusable components." },
      { title: "Editor-Friendly CMS", body: "Intuitive collections and blocks so your team publishes landing pages in minutes." },
      { title: "Core Web Vitals Engineering", body: "Asset minification, responsive WebP/AVIF media, and disciplined script loading." },
      { title: "Security Hardening", body: "Minimal vetted plugin footprint, least-privilege roles, and automated backup routines." },
      { title: "SEO-Ready Foundations", body: "Clean slugs, canonicals, XML sitemaps, Open Graph cards, and semantic HTML." },
      { title: "Safe Migrations & Redirects", body: "Full content transfer and 301 redirect mapping with zero downtime." },
    ],
    process: [
      { step: "01", title: "Content & Architecture Plan", body: "Define page types, CMS collections, and conversion journeys before building." },
      { step: "02", title: "Design System & Templates", body: "Establish global typography, colour tokens, and responsive component templates." },
      { step: "03", title: "Disciplined CMS Build", body: "Develop clean, maintainable templates with strict performance and accessibility checks." },
      { step: "04", title: "Training & Smooth Launch", body: "Cross-browser QA, SEO verification, and concise editor handover training." },
    ],
    stack: ["WordPress", "Gutenberg & Custom Blocks", "Elementor Pro", "Webflow CMS", "WooCommerce", "Cloudflare CDN", "Technical SEO", "Server-Side Caching"],
    audiences: [
      { title: "Marketing & Content Teams", body: "Teams that publish frequently and need full autonomy without waiting on developers." },
      { title: "Established Businesses Redesigning", body: "Companies modernising an outdated site while preserving years of search equity." },
      { title: "Agencies & Consultants", body: "Firms needing a credible, fast, easy-to-update web presence that converts inbound traffic." },
    ],
    standards: [
      { title: "Minimal Plugin Bloat", body: "Every dependency is justified; custom functionality is written cleanly rather than duct-taped." },
      { title: "Responsive Across Every Screen", body: "Tested across mobile phones, tablets, laptops, and wide desktop displays." },
      { title: "SEO & Redirect Integrity", body: "Clean metadata, proper H1–H3 hierarchy, and preserved URL equity." },
      { title: "Predictable Maintainability", body: "Structured naming conventions and documentation make future updates effortless." },
    ],
    faqs: [
      { q: `How do you keep ${name} sites fast and secure?`, a: "We avoid bloated multipurpose themes, use lightweight custom templates, optimise images and fonts, and enforce strict security and caching configurations." },
      { q: "Can you convert our Figma designs accurately?", a: "Yes. We translate Figma files with pixel precision, responsive breakpoints, and clean reusable classes or blocks." },
      { q: "Will we be locked into ongoing retainers?", a: "Never. You receive full admin ownership and documentation, with optional care plans only if you want ongoing support." },
      { q: "Can you migrate content from another platform?", a: "Yes — we handle full content migration, media transfer, and 301 redirect mapping." },
    ],
  }),

  software: (name) => ({
    challenges: [
      { title: "Outgrowing spreadsheets & SaaS workarounds", body: "Manual copy-pasting across disconnected tools slows teams down and introduces costly human error." },
      { title: "Brittle legacy codebases", body: "Poorly structured apps become expensive to change and break whenever new features are added." },
      { title: "Security & scalability gaps", body: "Weak authentication, unindexed queries, and missing validation create serious business risk." },
      { title: "Unclear engineering timelines", body: "Opaque agencies disappear for months and deliver software that doesn't match real workflows." },
    ],
    capabilities: [
      { title: "Full-Stack TypeScript Engineering", body: "Strict end-to-end type safety across React, Next.js, Node.js, and relational databases." },
      { title: "Relational Database Design", body: "Normalised MySQL/PostgreSQL schemas with proper indexing, migrations, and backup strategies." },
      { title: "Secure Auth & RBAC", body: "HTTP-only sessions, password hashing, rate limiting, CSRF defences, and role-based access." },
      { title: "Client Portals & Dashboards", body: "Fast, intuitive interfaces for real-time analytics, workflows, and customer self-service." },
      { title: "Resilient API Integrations", body: "Idempotent webhooks, retry queues, and structured error logging across third-party systems." },
      { title: "Cloud-Native Deployment", body: "Serverless and containerised architectures built for high availability and clean CI/CD." },
    ],
    process: [
      { step: "01", title: "Technical Discovery & Spec", body: "Map user roles, data models, edge cases, and integration contracts up front." },
      { step: "02", title: "Architecture & UI Prototyping", body: "Design the database schema, API boundaries, and interactive screens together." },
      { step: "03", title: "Iterative Engineering", body: "Ship tested, reviewable increments every week to a live staging environment." },
      { step: "04", title: "Hardening, Launch & Handover", body: "Security audit, load checks, production deployment, and full technical documentation." },
    ],
    stack: ["TypeScript", "Next.js & React", "Node.js", "Prisma ORM", "MySQL / TiDB / PostgreSQL", "REST & GraphQL APIs", "Vercel & Cloud Infra", "Automated Testing"],
    audiences: [
      { title: "Scaling B2B Companies", body: "Businesses building customer portals, booking engines, or internal operational software." },
      { title: "Founders Launching SaaS MVPs", body: "Entrepreneurs who need a production-ready foundation that won't require a rewrite at scale." },
      { title: "Operations Teams Integrating Systems", body: "Organisations connecting ERPs, CRMs, billing, and custom data pipelines reliably." },
    ],
    standards: [
      { title: "Strict TypeScript & Clean Code", body: "Zero shortcuts, modular service layers, and maintainable Git history." },
      { title: "Security Built-In", body: "Input validation (Zod), parameterised queries, rate limiting, and least-privilege credentials." },
      { title: "Performance-First Queries", body: "Indexed database queries, tagged server-side caching, and minimal client JS." },
      { title: "100% IP Ownership", body: "All source code, schemas, and infrastructure configs belong completely to your business." },
    ],
    faqs: [
      { q: `How do you scope and price ${name}?`, a: "We begin with a focused technical discovery to map data models and screens, then provide a transparent milestone-based proposal before writing production code." },
      { q: "Will we see progress during development?", a: "Yes — we deploy working increments to a staging URL regularly so you can test features in real time." },
      { q: "Can you integrate with our existing databases or third-party APIs?", a: "Yes. We routinely integrate payment gateways, CRMs, accounting software, email engines, and legacy REST/GraphQL APIs." },
      { q: "Do you provide post-launch support and feature iteration?", a: "Yes, we offer flexible ongoing engineering support and maintenance once your application is live." },
    ],
  }),

  design: (name) => ({
    challenges: [
      { title: "Confusing user journeys", body: "Visitors struggle to understand what you offer or what action to take next, hurting conversion." },
      { title: "Inconsistent brand visuals", body: "Mismatched typography, spacing, and components erode trust on high-ticket offers." },
      { title: "Unbuildable agency mockups", body: "Pretty static screens that ignore responsive edge cases slow down engineering and inflate cost." },
      { title: "Low accessibility & mobile usability", body: "Poor contrast and cramped tap targets exclude users and hurt search rankings." },
    ],
    capabilities: [
      { title: "User Research & Flows", body: "Structured information architecture and friction-free conversion journeys." },
      { title: "Wireframing & Prototyping", body: "Clickable interactive prototypes to validate flows before engineering begins." },
      { title: "Bespoke Visual Design", body: "Distinctive typography, colour systems, and visual hierarchy — never generic templates." },
      { title: "Scalable Design Systems", body: "Reusable Figma component libraries with clear tokens, states, and responsive rules." },
      { title: "Developer-Ready Handoff", body: "Clean specs, spacing systems, and interactive state definitions for smooth builds." },
      { title: "Conversion & UX Audits", body: "Evidence-based improvements to existing websites, dashboards, and checkouts." },
    ],
    process: [
      { step: "01", title: "Discovery & Positioning", body: "Understand your audience, brand tone, competitors, and primary conversion goals." },
      { step: "02", title: "Wireframes & Structure", body: "Map page hierarchy, copy placement, and interactive journeys rapidly." },
      { step: "03", title: "High-Fidelity Visual System", body: "Craft bespoke UI screens, design tokens, and responsive desktop/mobile layouts." },
      { step: "04", title: "Prototype & Dev Handoff", body: "Deliver interactive prototypes and organised component libraries ready for build." },
    ],
    stack: ["Figma", "Design Systems & Tokens", "Interactive Prototyping", "WCAG Accessibility", "Responsive Grid Systems", "Micro-Interaction Specs"],
    audiences: [
      { title: "Brands Elevating Positioning", body: "Companies ready to look like an established category leader across Australia and Europe." },
      { title: "SaaS & Product Teams", body: "Teams designing complex dashboards, onboarding flows, or customer portals." },
      { title: "Founders Preparing for Build", body: "Businesses wanting validated prototypes and specs before investing in full development." },
    ],
    standards: [
      { title: "WCAG AA Contrast & Legibility", body: "Accessible typography scales, focus states, and colour contrast across all screens." },
      { title: "Engineered to Be Built", body: "Designed by people who also ship production frontend code — zero impossible layouts." },
      { title: "Consistent Component Tokens", body: "Unified spacing, radii, and elevation scales keep future pages cohesive." },
      { title: "Mobile & Desktop Parity", body: "Every layout is thoughtfully crafted for phones, tablets, and large monitors." },
    ],
    faqs: [
      { q: `What deliverables do we receive with ${name}?`, a: "You receive organised Figma files, a reusable component and token library, responsive desktop/mobile screens, and clickable prototypes." },
      { q: "Can you also develop the designs you create?", a: "Yes — we handle both UI/UX design and full-stack implementation so nothing is lost in translation." },
      { q: "Do you redesign existing products without disrupting current users?", a: "Yes. We audit existing friction points and deliver phased UI upgrades that improve usability cleanly." },
      { q: "How many revision rounds are included?", a: "We collaborate closely at every milestone (wireframes, visual direction, full screens) so feedback is incorporated early and smoothly." },
    ],
  }),

  seo: (name) => ({
    challenges: [
      { title: "Invisible to high-intent buyers", body: "Strong businesses lose daily leads to competitors simply because their site isn't structured for search." },
      { title: "Hidden technical crawl blockers", body: "Broken canonicals, slow rendering, and messy URLs prevent Google from indexing key pages." },
      { title: "Vanity traffic that doesn't convert", body: "Chasing irrelevant keywords brings clicks without qualified inquiries." },
      { title: "Slow Core Web Vitals", body: "Heavy JavaScript and unoptimised media drag down both rankings and visitor engagement." },
    ],
    capabilities: [
      { title: "Technical SEO Audits & Fixes", body: "Crawlability, indexation control, canonical tags, redirect chains, and clean architecture." },
      { title: "Structured Data (JSON-LD)", body: "Organization, Service, FAQ, Article, and Breadcrumb schema for rich search snippets." },
      { title: "Keyword & Market Research", body: "Commercial-intent keyword mapping tailored to Australia, Europe, and global buyers." },
      { title: "On-Page & Content Architecture", body: "Semantic headings, internal linking graphs, and persuasive metadata that earns clicks." },
      { title: "Core Web Vitals Engineering", body: "LCP, INP, and CLS optimisation through real code, caching, and asset improvements." },
      { title: "Search Console & Transparent Reporting", body: "Clear tracking of impressions, rankings, indexed pages, and organic lead conversions." },
    ],
    process: [
      { step: "01", title: "Full Technical & Market Audit", body: "Crawl your site, review Search Console data, and benchmark ranking competitors." },
      { step: "02", title: "Foundation & Speed Fixes", body: "Resolve indexation errors, structured data gaps, and Core Web Vitals bottlenecks." },
      { step: "03", title: "Content & Internal Linking", body: "Optimise core service pages and build topical authority without keyword stuffing." },
      { step: "04", title: "Measure & Compound", body: "Track real rankings and conversions monthly, refining strategy around highest-ROI pages." },
    ],
    stack: ["Google Search Console", "Technical Audits", "Schema.org JSON-LD", "Core Web Vitals", "Server-Side Rendering", "XML Sitemaps & Robots", "Local & International SEO", "First-Party Analytics"],
    audiences: [
      { title: "B2B & Service Agencies", body: "Firms targeting high-value commercial search queries across Australia and Europe." },
      { title: "E-Commerce Stores", body: "Online brands seeking compounding organic revenue alongside paid acquisition." },
      { title: "Sites Recovering from Redesigns", body: "Businesses needing technical diagnosis after a migration or traffic drop." },
    ],
    standards: [
      { title: "100% White-Hat & Truthful", body: "Zero spammy backlinks, doorway pages, or misleading schema — built for lasting rankings." },
      { title: "Engineering-Backed Execution", body: "We don't just hand you a PDF checklist — we actually implement the technical fixes in code." },
      { title: "Conversion-Focused Metrics", body: "Success is measured by qualified inquiries and revenue, not vanity impressions alone." },
      { title: "Clear Monthly Visibility", body: "Plain-English reporting tied directly to Google Search Console and analytics data." },
    ],
    faqs: [
      { q: `How soon can we see results from ${name}?`, a: "Technical and speed improvements take effect as soon as Google recrawls your site (days to weeks), while competitive organic rankings typically compound meaningfully over 3–6 months." },
      { q: "Do you implement the technical fixes yourselves?", a: "Yes — unlike pure SEO consultancies, we are software engineers who implement schema, rendering, caching, and speed fixes directly." },
      { q: "Can you target Australia and Europe simultaneously?", a: "Yes. We structure international positioning, clean URLs, and truthful regional service coverage without duplicate-content penalties." },
      { q: "Will we have full access to Search Console and analytics?", a: "Always. All properties and data remain 100% under your company's ownership." },
    ],
  }),

  automation: (name) => ({
    challenges: [
      { title: "Leads slipping through the cracks", body: "Slow manual follow-up and unorganised spreadsheets cause warm prospects to go cold." },
      { title: "Hours wasted on repetitive admin", body: "Copy-pasting data between forms, CRMs, Slack, and invoicing drains skilled team time." },
      { title: "Fragile automations that fail silently", body: "Quick zaps without error handling break unnoticed and lose critical customer records." },
      { title: "Messy, unused CRMs", body: "Over-complicated pipelines with dirty data mean sales teams stop updating them." },
    ],
    capabilities: [
      { title: "End-to-End Lead Pipelines", body: "Instant capture, enrichment, CRM deal creation, and automated multi-step follow-up." },
      { title: "GoHighLevel Architecture", body: "Clean funnels, calendars, snapshots, SMS/email sequences, and pipeline triggers." },
      { title: "n8n, Zapier & Make Workflows", body: "Branching logic, data transformation, webhook orchestration, and self-hosted n8n options." },
      { title: "Custom API Bridges", body: "When native connectors don't exist, we write reliable custom API integrations." },
      { title: "Error Handling & Retries", body: "Idempotency keys, retry backoffs, and instant alerts if any downstream service fails." },
      { title: "Documentation & Handover", body: "Visual workflow maps and clear SOPs so your team understands every automation." },
    ],
    process: [
      { step: "01", title: "Process Mapping", body: "Document your current lead-to-cash or operational workflow and spot manual bottlenecks." },
      { step: "02", title: "Platform & Pipeline Design", body: "Choose the most cost-effective stack (GHL, n8n, Make, Zapier, or custom code)." },
      { step: "03", title: "Build, Test & Edge-Case QA", body: "Implement automations with validation, duplicate protection, and error alerts." },
      { step: "04", title: "Rollout & Team Enablement", body: "Go live with monitoring and a walkthrough so your team can run it confidently." },
    ],
    stack: ["GoHighLevel (GHL)", "n8n", "Make.com", "Zapier", "Webhooks & REST APIs", "HubSpot & Pipedrive", "Resend & Transactional Email", "AI Enrichment Nodes"],
    audiences: [
      { title: "Sales-Driven Service Businesses", body: "Teams wanting instant speed-to-lead, automated reminders, and clear pipeline visibility." },
      { title: "Agencies & Consultancies", body: "Firms automating client onboarding, proposal triggers, and recurring reporting." },
      { title: "Growing Operations Teams", body: "Companies cutting manual data entry across billing, support, and fulfilment." },
    ],
    standards: [
      { title: "Zero Lost Records", body: "Deduplication, retry queues, and dead-letter logging prevent silent data drops." },
      { title: "Cost-Efficient Execution", body: "Optimised task usage (and self-hosted n8n where ideal) keeps monthly SaaS bills lean." },
      { title: "Clean CRM Hygiene", body: "Structured fields, tags, and statuses designed around how your team actually sells." },
      { title: "GDPR & Privacy Mindful", body: "Minimal data replication and secure credential storage across every connected app." },
    ],
    faqs: [
      { q: `Which automation platform is right for ${name}?`, a: "We recommend based on your volume and budget: Zapier for quick SaaS links, Make.com for visual branching, n8n for complex/high-volume or self-hosted control, and GoHighLevel for all-in-one sales pipelines." },
      { q: "Can you clean up and fix our existing broken workflows?", a: "Yes. We audit existing Zaps, Make scenarios, or GHL setups, fix silent failures, and simplify bloated chains." },
      { q: "What happens if a third-party app has temporary downtime?", a: "We design workflows with retry logic and alert notifications so no lead or order is quietly lost." },
      { q: "Can AI steps be added inside our workflows?", a: "Yes — we regularly embed LLM classification, summarisation, and draft generation directly inside n8n and Make pipelines." },
    ],
  }),

  support: (name) => ({
    challenges: [
      { title: "Unexpected downtime or broken updates", body: "Unchecked plugin, dependency, or server updates break checkout flows and forms at the worst moments." },
      { title: "No reliable technical partner on call", body: "Scrambling to find a freelancer every time a bug appears costs time and revenue." },
      { title: "Gradual speed & SEO decay", body: "Without periodic care, sites accumulate oversized media, broken links, and outdated packages." },
      { title: "Security vulnerabilities", body: "Unpatched frameworks and missing backups leave businesses exposed to data loss." },
    ],
    capabilities: [
      { title: "Proactive Updates & Patching", body: "Scheduled core, package, and security updates tested before reaching production." },
      { title: "Automated Backups & Restore Drills", body: "Verified database and asset backups with documented recovery steps." },
      { title: "Uptime & Error Monitoring", body: "Continuous checks on critical pages, APIs, and form submission flows." },
      { title: "Content & Landing Page Updates", body: "Fast turnaround on new sections, copy refinements, and campaign pages." },
      { title: "Performance & SEO Health Checks", body: "Ongoing Core Web Vitals, broken-link, and Search Console hygiene." },
      { title: "Priority Technical Support", body: "Direct access to engineers who already know your architecture." },
    ],
    process: [
      { step: "01", title: "Baseline Health Audit", body: "Review hosting, backups, security headers, dependencies, and monitoring." },
      { step: "02", title: "Stabilise & Safeguard", body: "Configure automated backups, uptime alerts, and resolve immediate technical debt." },
      { step: "03", title: "Predictable Monthly Care", body: "Execute updates, small enhancements, and performance checks on a steady cadence." },
      { step: "04", title: "Clear Monthly Reporting", body: "Concise summary of work completed, uptime, and recommended improvements." },
    ],
    stack: ["Next.js & Node.js", "WordPress & Shopify", "Vercel & Cloud Hosting", "TiDB / MySQL / Postgres", "Cloudflare", "Automated Backups", "Uptime Monitoring", "Security Hardening"],
    audiences: [
      { title: "Businesses Without an In-House Dev Team", body: "Companies wanting a dependable senior engineering partner on standby." },
      { title: "High-Traffic Content & E-Com Sites", body: "Brands where downtime or broken forms directly impact daily revenue." },
      { title: "Post-Launch Digital Products", body: "Teams that want steady, measured improvements month after month." },
    ],
    standards: [
      { title: "Tested Before Production", body: "Changes are verified in staging or local builds before touching your live site." },
      { title: "Clear Response Expectations", body: "Prompt, transparent communication aligned with Australian and European workdays." },
      { title: "No Surprise Billing", body: "Predictable care scope with clear written approval before any out-of-scope work." },
      { title: "Full Transparency", body: "Every update, fix, and backup check is logged and shared clearly." },
    ],
    faqs: [
      { q: `What is included in ${name}?`, a: "Proactive updates, verified backups, security & uptime monitoring, bug fixes, and scheduled content or minor feature improvements." },
      { q: "Can you maintain a website that another agency originally built?", a: "Yes. We start with a baseline health audit to document the codebase and infrastructure before taking over care." },
      { q: "How quickly do you respond to urgent issues?", a: "Urgent production incidents receive priority triage, and routine requests are handled promptly within one business day." },
      { q: "Are we locked into a long-term contract?", a: "No. Care plans are flexible and transparent so we earn your partnership every month." },
    ],
  }),

  web: (name) => ({
    challenges: [
      { title: "Outdated sites that hurt credibility", body: "High-value prospects judge your engineering quality within seconds of landing on your homepage." },
      { title: "Slow pages & poor mobile UX", body: "Sluggish load times and clunky mobile layouts cause visitors to bounce before reading your offer." },
      { title: "Hard-to-manage content", body: "Hardcoded pages force you to wait on a developer just to update pricing, services, or case studies." },
      { title: "Pretty designs that fail to convert", body: "Sites built without SEO architecture or clear lead funnels look nice but generate few inquiries." },
    ],
    capabilities: [
      { title: "Bespoke Brand-First Design", body: "Custom visual identity and layout tailored to your positioning — never a generic template." },
      { title: "Modern Full-Stack Build", body: "Fast server-rendered pages, smooth purposeful interactions, and clean semantic markup." },
      { title: "Dynamic Admin & CMS Control", body: "Manage pages, services, projects, blog posts, and leads effortlessly from your dashboard." },
      { title: "Conversion-Engineered Funnels", body: "Clear messaging hierarchy, dynamic inquiry forms, CRM sync, and automated email confirmations." },
      { title: "Technical SEO Built In", body: "Structured JSON-LD schema, dynamic sitemaps, canonicals, and Core Web Vitals speed." },
      { title: "Responsive & Accessible", body: "Crafted for every screen size with WCAG accessibility and reduced-motion support." },
    ],
    process: [
      { step: "01", title: "Strategy & Messaging", body: "Align on target markets, audience journeys, SEO architecture, and conversion goals." },
      { step: "02", title: "Design System & UI", body: "Craft bespoke visual direction, typography, components, and interactive prototypes." },
      { step: "03", title: "Engineering & CMS Setup", body: "Build responsive, database-driven pages with strict performance and security standards." },
      { step: "04", title: "QA, SEO & Launch", body: "Cross-device testing, Search Console & analytics setup, and smooth production launch." },
    ],
    stack: ["Next.js & React", "TypeScript", "Tailwind CSS", "WordPress & Webflow", "Prisma & Cloud SQL", "Resend Email", "Technical SEO & JSON-LD", "Vercel Edge"],
    audiences: [
      { title: "Ambitious B2B & Tech Companies", body: "Organisations targeting clients across Australia, Europe, and international markets." },
      { title: "Growing Service Firms", body: "Businesses upgrading from basic brochure sites to a dynamic, lead-generating digital platform." },
      { title: "Founders Launching New Brands", body: "Entrepreneurs who want an authoritative, scalable web presence from day one." },
    ],
    standards: [
      { title: "90+ Performance Mindset", body: "Minimal JavaScript, server components by default, smart caching, and optimised media." },
      { title: "Enterprise Security Hygiene", body: "CSP & HSTS headers, rate-limited forms, CSRF protection, and sanitised rich content." },
      { title: "International SEO Ready", body: "Truthful schema, clean URLs, and Search Console readiness out of the box." },
      { title: "Full Code & Domain Ownership", body: "Your Git repository, database, and hosting remain 100% under your control." },
    ],
    faqs: [
      { q: `How long does a ${name} project usually take?`, a: "Most marketing and agency websites launch in 3–5 weeks; larger database-driven platforms with custom admin portals typically take 5–8 weeks." },
      { q: "Will our website be editable without writing code?", a: "Yes. We build clean CMS / admin interfaces so you can update services, projects, blog articles, and copy anytime." },
      { q: "Is SEO included in the website build?", a: "Yes — technical SEO (SSR, semantic HTML, JSON-LD structured data, XML sitemap, canonical URLs, and Core Web Vitals) is built in from the start." },
      { q: "Do you work with clients in Australia and Europe?", a: "Yes, Australia and Europe are our primary markets, and we collaborate seamlessly across time zones." },
    ],
  }),
};

export function getServiceBlueprint(name: string, slug: string, categorySlug?: string | null): ServiceBlueprint {
  const domain = detectDomain(slug, categorySlug);
  return BLUEPRINTS[domain](name);
}
