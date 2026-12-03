/** Initial service catalogue (indicative copy — fully editable in Admin → Services). */

export type SeedService = {
  name: string;
  icon: string;
  summary: string;
  features: string[];
  body: string[];
  featured?: boolean;
};

export type SeedServiceCategory = { name: string; description: string; services: SeedService[] };

export const SERVICE_CATALOGUE: SeedServiceCategory[] = [
  {
    name: "Web Design & Development",
    description: "Fast, search-ready websites on the right platform for your business.",
    services: [
      {
        name: "Website Design & Development",
        icon: "layout",
        featured: true,
        summary: "Custom, conversion-focused websites engineered for speed, accessibility and search visibility.",
        features: ["Bespoke design system", "Responsive, accessible build", "Core Web Vitals optimised", "CMS your team can use"],
        body: [
          "Your website is often the first serious conversation a prospect has with your business. We design and build sites that make that conversation easy — clear messaging, considered visual design, and engineering that keeps pages fast on every device.",
          "Every build starts with structure: audiences, journeys, and the content each page needs to convert. From there we create a design system, develop with semantic, accessible markup, and connect a CMS so your team can publish without a developer.",
        ],
      },
      {
        name: "WordPress Development",
        icon: "wordpress",
        featured: true,
        summary: "Secure, maintainable WordPress builds — custom themes, Gutenberg blocks and clean plugin architecture.",
        features: ["Custom themes & blocks", "Performance & security hardening", "WooCommerce", "Clean, documented code"],
        body: [
          "WordPress powers a large share of the web because it is flexible and familiar. We build WordPress sites the disciplined way: lightweight custom themes, purpose-built blocks, and a minimal, vetted plugin footprint.",
          "The result is a site editors enjoy using, that stays fast as content grows, and that is straightforward to maintain and update.",
        ],
      },
      {
        name: "Elementor Development",
        icon: "blocks",
        summary: "Pixel-accurate Elementor builds with reusable templates, global styles and performance tuning.",
        features: ["Global design tokens", "Reusable templates", "Theme Builder layouts", "Speed optimisation"],
        body: [
          "Elementor gives marketing teams visual control. We set it up so that control doesn't turn into inconsistency: global colours and typography, structured templates, and sensible restrictions.",
          "We also address Elementor's common performance pitfalls — asset loading, DOM depth and image handling — so the site stays quick.",
        ],
      },
      {
        name: "Shopify Development",
        icon: "cart",
        featured: true,
        summary: "High-converting Shopify stores, custom themes and app integrations built for growth.",
        features: ["Custom Online Store 2.0 themes", "Store setup & migration", "App & ERP integrations", "Checkout-focused UX"],
        body: [
          "We design and develop Shopify stores that look distinctive and sell efficiently — from theme customisation to fully bespoke Online Store 2.0 themes.",
          "We integrate the apps, payment options and back-office systems your operation depends on, and structure collections and product data for search and merchandising.",
        ],
      },
      {
        name: "Webflow Development",
        icon: "webflow",
        summary: "Design-led Webflow sites with structured CMS collections and smooth, purposeful interactions.",
        features: ["Figma to Webflow", "CMS collections", "Interactions & motion", "SEO-ready structure"],
        body: [
          "Webflow is ideal for design-driven marketing sites. We build clean class systems, well-modelled CMS collections and interactions that support the content rather than distract from it.",
        ],
      },
      {
        name: "E-commerce Development",
        icon: "store",
        summary: "End-to-end online stores — catalogue, checkout, payments and fulfilment workflows.",
        features: ["Platform selection", "Payments & shipping", "Inventory integrations", "Conversion optimisation"],
        body: [
          "Whether it's Shopify, WooCommerce or a custom storefront, we build e-commerce experiences around trust and speed: clear product pages, frictionless checkout and reliable order workflows.",
        ],
      },
      {
        name: "Website Migration",
        icon: "migrate",
        summary: "Platform and hosting migrations that protect your rankings, content and uptime.",
        features: ["URL mapping & redirects", "Content migration", "SEO preservation", "Zero-downtime cutover"],
        body: [
          "Migrations are where search visibility is most often lost. We plan every move with a full URL inventory, redirect map, and pre- and post-launch checks so traffic carries over.",
        ],
      },
    ],
  },
  {
    name: "Software & Applications",
    description: "Custom software that fits how your business actually works.",
    services: [
      {
        name: "Custom Web Applications",
        icon: "app",
        featured: true,
        summary: "Bespoke, database-driven web applications — portals, dashboards and internal tools.",
        features: ["Full-stack TypeScript", "Secure authentication", "Relational data modelling", "Scalable cloud deployment"],
        body: [
          "When off-the-shelf software forces your team into workarounds, a custom application can pay for itself quickly. We build portals, dashboards, booking systems and internal tools tailored to your processes.",
          "We use modern, well-supported stacks, design data models carefully, and ship in small increments so you see progress early and often.",
        ],
      },
      {
        name: "Mobile Application Development",
        icon: "mobile",
        summary: "Cross-platform mobile apps that share logic with your web platform.",
        features: ["iOS & Android", "Shared API backend", "Offline-friendly patterns", "App store deployment"],
        body: [
          "We build cross-platform mobile applications that connect to the same secure APIs as your web platform, keeping business logic in one place and reducing long-term maintenance.",
        ],
      },
      {
        name: "API Integrations",
        icon: "plug",
        summary: "Connect your website, CRM, payments and operations tools into one reliable data flow.",
        features: ["REST & GraphQL APIs", "Webhooks", "Data synchronisation", "Error handling & monitoring"],
        body: [
          "Disconnected systems create duplicate data entry and errors. We design integrations with proper authentication, retries and logging, so data moves reliably between the tools you already use.",
        ],
      },
    ],
  },
  {
    name: "Design",
    description: "Interfaces that are clear, consistent and built to be implemented.",
    services: [
      {
        name: "UI/UX Design",
        icon: "pen",
        summary: "Research-informed interface design and design systems that developers can build precisely.",
        features: ["User journeys & wireframes", "High-fidelity UI", "Design systems", "Interactive prototypes"],
        body: [
          "Good design reduces friction for users and ambiguity for developers. We move from journeys and wireframes to polished interfaces and component-based design systems.",
        ],
      },
    ],
  },
  {
    name: "Search & Performance",
    description: "Visibility and speed, measured and improved.",
    services: [
      {
        name: "Search Engine Optimization",
        icon: "search",
        featured: true,
        summary: "Sustainable SEO strategy — technical foundations, content and authority for international markets.",
        features: ["Keyword & competitor research", "On-page optimisation", "Content strategy", "Transparent reporting"],
        body: [
          "SEO is a long-term investment, and we treat it that way. We start with research into how your customers search, fix the technical foundations, and build content that genuinely answers their questions.",
          "For businesses targeting Australia and Europe, we structure sites and content for the right markets without resorting to duplicate pages or misleading tactics.",
        ],
      },
      {
        name: "Technical SEO",
        icon: "cpu",
        summary: "Crawlability, indexation, structured data and site architecture, audited and fixed.",
        features: ["Technical audits", "Structured data", "Indexation control", "Site architecture"],
        body: [
          "Technical SEO removes the obstacles between your content and search engines: crawl budget, rendering, canonicalisation, internal linking and structured data.",
        ],
      },
      {
        name: "Local SEO",
        icon: "pin",
        summary: "Visibility for location-based searches through accurate profiles and locally relevant content.",
        features: ["Business profile optimisation", "Citation consistency", "Local landing content", "Review strategy"],
        body: [
          "For businesses that serve specific cities or regions, local SEO helps you appear when nearby customers search — built on accurate business information and genuinely local content.",
        ],
      },
      {
        name: "Performance Optimization",
        icon: "gauge",
        summary: "Faster load times and better Core Web Vitals through measured, targeted engineering.",
        features: ["Core Web Vitals", "Image & font optimisation", "Caching & CDN", "JavaScript reduction"],
        body: [
          "Speed affects conversions, rankings and user trust. We profile real bottlenecks — render-blocking resources, oversized images, heavy scripts — and fix them in order of impact.",
        ],
      },
    ],
  },
  {
    name: "AI & Intelligent Automation",
    description: "Production-grade AI agents, chatbots, voice assistants and LLM integrations built for measurable ROI.",
    services: [
      {
        name: "AI Chatbots & Custom Agents",
        icon: "cpu",
        featured: true,
        summary: "24/7 website, WhatsApp and CRM AI assistants trained on your business knowledge to qualify leads and book appointments.",
        features: ["Custom knowledge-base (RAG) training", "Website, WhatsApp & CRM deployment", "Lead qualification & booking handoff", "Guardrails & human escalation"],
        body: [
          "Modern AI assistants go far beyond scripted FAQ widgets. We engineer custom AI agents grounded in your actual services, pricing rules and documentation so prospects receive accurate, helpful answers instantly.",
          "Every chatbot integrates directly with your CRM, calendar or inquiry pipeline — capturing qualified leads, scheduling calls, and escalating complex questions to your team with full conversation context.",
        ],
      },
      {
        name: "AI Workflow Automation",
        icon: "workflow",
        featured: true,
        summary: "LLM-powered operational workflows using n8n, OpenAI, Gemini and Claude to automate triage, reporting and data processing.",
        features: ["Document & email extraction", "Automated support & lead triage", "n8n, Make & custom orchestration", "Human-in-the-loop approvals"],
        body: [
          "Combine deterministic workflow automation with modern language models to eliminate hours of repetitive knowledge work — from summarising client briefs and routing support tickets to enriching CRM records automatically.",
          "We design resilient pipelines with validation, error alerts, and predictable token budgets so automations run reliably at scale.",
        ],
      },
      {
        name: "AI Integrations & LLM Engineering",
        icon: "plug",
        summary: "Embed OpenAI, Gemini, Anthropic and semantic vector search directly into your existing web applications and SaaS products.",
        features: ["OpenAI, Claude & Gemini APIs", "RAG & vector search pipelines", "Structured JSON tool calling", "Latency & cost optimisation"],
        body: [
          "We integrate production AI capabilities directly into custom web apps, portals and internal tools — with streaming interfaces, strict schema validation, rate limiting and evaluation harnesses.",
        ],
      },
      {
        name: "AI Voice Agents & Call Automation",
        icon: "mobile",
        summary: "Natural conversational AI voice assistants for inbound call handling, lead qualification and appointment scheduling.",
        features: ["Inbound & outbound call flows", "CRM & GoHighLevel sync", "Real-time calendar booking", "Call transcripts & summaries"],
        body: [
          "Never miss an after-hours inquiry. We build responsive AI voice agents that answer common questions, qualify prospects, book appointments and log structured transcripts directly into your CRM.",
        ],
      },
      {
        name: "AI Strategy & Implementation Consulting",
        icon: "rocket",
        summary: "Practical AI readiness audits, use-case prioritisation and phased roadmaps tailored to your operations.",
        features: ["Workflow & ROI audit", "Tool & model selection", "Privacy & compliance guidance", "Phased delivery roadmap"],
        body: [
          "Not every problem needs an LLM. We audit your existing workflows, identify where AI delivers genuine time or revenue gains, and map out a realistic, privacy-conscious implementation plan.",
        ],
      },
    ],
  },
  {
    name: "Automation & CRM",
    description: "Remove repetitive work and keep every lead moving.",
    services: [
      {
        name: "GoHighLevel Development",
        icon: "dashboard",
        featured: true,
        summary: "GoHighLevel funnels, pipelines, automations and snapshots configured for your sales process.",
        features: ["Funnels & websites", "Pipelines & workflows", "SMS & email automation", "Snapshots"],
        body: [
          "GoHighLevel can run an entire lead-to-client pipeline. We configure funnels, calendars, pipelines and workflows around how you sell, and document them so your team can manage them confidently.",
        ],
      },
      {
        name: "CRM Setup",
        icon: "users",
        summary: "CRM configuration, data migration and pipeline design that your sales team will actually use.",
        features: ["Pipeline design", "Data migration", "Lead capture integration", "Team training"],
        body: [
          "A CRM is only valuable if it reflects reality. We design pipelines and fields around your sales process, migrate existing data cleanly, and connect your lead sources.",
        ],
      },
      {
        name: "Workflow Automation",
        icon: "workflow",
        featured: true,
        summary: "Automate hand-offs, notifications and data entry across the tools your team relies on.",
        features: ["Process mapping", "Multi-step workflows", "Error alerts", "Documentation"],
        body: [
          "We map how work currently moves through your business, identify the repetitive steps, and automate them with reliable, monitored workflows.",
        ],
      },
      {
        name: "n8n Automation",
        icon: "nodes",
        summary: "Flexible, self-hostable n8n workflows for complex logic and data-heavy automation.",
        features: ["Self-hosted or cloud", "Custom code nodes", "API orchestration", "AI-assisted steps"],
        body: [
          "n8n is excellent for complex, branching workflows and data transformation. We build maintainable n8n flows and can host them in your own infrastructure for full data control.",
        ],
      },
      {
        name: "Zapier Automation",
        icon: "zap",
        summary: "Quick, dependable Zapier automations connecting thousands of SaaS tools.",
        features: ["Multi-step Zaps", "Filters & paths", "Formatter logic", "Task optimisation"],
        body: [
          "Zapier is the fastest way to connect popular SaaS tools. We design Zaps that are efficient with tasks, handle edge cases, and are easy to understand later.",
        ],
      },
      {
        name: "Make.com Automation",
        icon: "gears",
        summary: "Visual Make.com scenarios for advanced routing, iteration and data mapping.",
        features: ["Complex scenarios", "Routers & iterators", "Data stores", "Error handling"],
        body: [
          "Make.com offers powerful visual automation with fine-grained control. We build scenarios with proper error handling and clear structure.",
        ],
      },
      {
        name: "Business Process Automation",
        icon: "rocket",
        summary: "End-to-end automation of operational processes — from lead intake to invoicing.",
        features: ["Process discovery", "System integration", "Custom automation services", "ROI tracking"],
        body: [
          "We look at your operations as a whole — sales, onboarding, delivery, invoicing — and design automation that removes bottlenecks across departments.",
        ],
      },
    ],
  },
  {
    name: "Care & Support",
    description: "Keep your digital platforms secure, current and improving.",
    services: [
      {
        name: "Website Maintenance",
        icon: "wrench",
        summary: "Updates, backups, security monitoring and fixes — handled proactively.",
        features: ["Core & plugin updates", "Backups & restore tests", "Security monitoring", "Uptime checks"],
        body: [
          "Websites need care to stay secure and fast. We handle updates, backups and monitoring on a predictable schedule, and fix issues before they become incidents.",
        ],
      },
      {
        name: "Website Management",
        icon: "layout",
        summary: "Ongoing content updates, landing pages and improvements without hiring in-house.",
        features: ["Content updates", "New landing pages", "Monthly improvements", "Analytics reviews"],
        body: [
          "We act as your on-call web team — publishing content, building new pages and making steady improvements guided by analytics.",
        ],
      },
      {
        name: "Ongoing Technical Support",
        icon: "lifebuoy",
        summary: "Responsive technical support for your website, applications and automations.",
        features: ["Priority response", "Bug fixing", "Technical advice", "Monthly reporting"],
        body: [
          "When something breaks or you need technical guidance, you get a team that already knows your systems — with clear response times and reporting.",
        ],
      },
    ],
  },
];

export const TECHNOLOGY_CATALOGUE: Array<{ name: string; description: string; items: Array<{ name: string; description: string }> }> = [
  {
    name: "CMS & Website Builders",
    description: "Managed platforms your team can confidently run day to day.",
    items: [
      { name: "WordPress", description: "Custom themes, blocks and WooCommerce" },
      { name: "Elementor", description: "Structured, performance-tuned builds" },
      { name: "Webflow", description: "Design-led sites with CMS collections" },
      { name: "Shopify", description: "Online Store 2.0 themes and apps" },
      { name: "Headless & other CMS", description: "Sanity, Strapi, Contentful and more" },
    ],
  },
  {
    name: "Automation",
    description: "Workflow and AI platforms that remove repetitive work.",
    items: [
      { name: "GoHighLevel (GHL)", description: "Funnels, pipelines and workflows" },
      { name: "n8n", description: "Complex, self-hostable AI & API workflows" },
      { name: "Zapier & Make.com", description: "Fast SaaS-to-SaaS and branching automation" },
      { name: "AI Agents & Chatbots", description: "OpenAI, Gemini & Claude assistants with RAG" },
    ],
  },
  {
    name: "Development",
    description: "Custom engineering when platforms aren't enough.",
    items: [
      { name: "Custom Web Applications", description: "Portals, dashboards, internal tools" },
      { name: "Full-Stack Development", description: "TypeScript, React, Next.js, Node.js" },
      { name: "API Integrations", description: "REST, GraphQL and webhooks" },
      { name: "Database-Driven Systems", description: "MySQL, PostgreSQL, relational design" },
      { name: "Business Automation", description: "Custom automation services" },
    ],
  },
];
