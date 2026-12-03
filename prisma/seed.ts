import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { SERVICE_CATALOGUE, TECHNOLOGY_CATALOGUE } from "./seed-data/services";
import { settingsDefaults } from "../src/lib/settings-schema";
import { DEFAULT_TEMPLATES } from "../src/lib/email/defaults";
import { slugify } from "../src/lib/utils";

const db = new PrismaClient();

async function main() {
  console.log("Seeding Fezzit database...");

  // 1. Admin user (from env vars, no hardcoded password in code)
  const adminEmail = (process.env.ADMIN_SEED_EMAIL ?? "developerforhirre@gmail.com").trim().toLowerCase();
  const adminName = process.env.ADMIN_SEED_NAME ?? "Hammad Saif";
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  if (adminPassword) {
    const existing = await db.adminUser.findUnique({ where: { email: adminEmail } });
    if (!existing) {
      await db.adminUser.create({
        data: {
          email: adminEmail,
          name: adminName,
          passwordHash: await bcrypt.hash(adminPassword, 12),
          role: "OWNER",
        },
      });
      console.log(`Created admin user: ${adminEmail}`);
    }
  } else {
    console.log("ADMIN_SEED_PASSWORD not set — skipping admin user creation.");
  }

  // 2. Site Settings
  for (const [key, value] of Object.entries(settingsDefaults)) {
    await db.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: {},
    });
  }

  // 3. Navigation items
  const navCount = await db.navigationItem.count();
  if (navCount === 0) {
    await db.navigationItem.createMany({
      data: [
        { label: "Services", href: "/services", order: 1 },
        { label: "Projects", href: "/projects", order: 2 },
        { label: "About", href: "/about", order: 3 },
        { label: "Insights", href: "/blog", order: 4 },
        { label: "Reviews", href: "/reviews", order: 5 },
        { label: "Contact", href: "/contact", order: 6 },
      ],
    });
  }

  // 4. Footer links
  const footerCount = await db.footerLink.count();
  if (footerCount === 0) {
    await db.footerLink.createMany({
      data: [
        { group: "Company", label: "About Us", href: "/about", order: 1 },
        { group: "Company", label: "Our Projects", href: "/projects", order: 2 },
        { group: "Company", label: "Insights", href: "/blog", order: 3 },
        { group: "Company", label: "Reviews", href: "/reviews", order: 4 },
        { group: "Company", label: "Contact", href: "/contact", order: 5 },
        { group: "Services", label: "Website Design & Development", href: "/services/website-design-and-development", order: 1 },
        { group: "Services", label: "Custom Web Applications", href: "/services/custom-web-applications", order: 2 },
        { group: "Services", label: "Search Engine Optimization", href: "/services/search-engine-optimization", order: 3 },
        { group: "Services", label: "GoHighLevel Development", href: "/services/gohighlevel-development", order: 4 },
        { group: "Services", label: "Workflow Automation", href: "/services/workflow-automation", order: 5 },
        { group: "Legal", label: "Privacy Policy", href: "/privacy-policy", order: 1 },
        { group: "Legal", label: "Terms & Conditions", href: "/terms-and-conditions", order: 2 },
        { group: "Legal", label: "Cookie Policy", href: "/cookie-policy", order: 3 },
      ],
    });
  }

  // 5. Services & Categories
  let serviceOrder = 1;
  for (let cIdx = 0; cIdx < SERVICE_CATALOGUE.length; cIdx++) {
    const cat = SERVICE_CATALOGUE[cIdx];
    const catSlug = slugify(cat.name);
    const dbCat = await db.serviceCategory.upsert({
      where: { slug: catSlug },
      create: { name: cat.name, slug: catSlug, description: cat.description, order: cIdx + 1 },
      update: {},
    });

    for (const svc of cat.services) {
      const svcSlug = slugify(svc.name);
      const htmlContent = svc.body.map((p) => `<p>${p}</p>`).join("\n");
      await db.service.upsert({
        where: { slug: svcSlug },
        create: {
          name: svc.name,
          slug: svcSlug,
          summary: svc.summary,
          content: htmlContent,
          icon: svc.icon,
          features: svc.features,
          pricingType: "QUOTE",
          currency: "USD",
          pricingNote: "Tailored to scope — request a custom quote.",
          showPricing: false,
          seoTitle: `${svc.name} | Fezzit Technologies`,
          metaDescription: svc.summary,
          status: "PUBLISHED",
          order: serviceOrder++,
          isFeatured: Boolean(svc.featured),
          ctaLabel: "Discuss this service",
          ctaHref: `/contact?service=${svcSlug}#inquiry`,
          showInquiryForm: true,
          categoryId: dbCat.id,
        },
        update: {},
      });
    }
  }

  // 6. Technology categories & items
  for (let tIdx = 0; tIdx < TECHNOLOGY_CATALOGUE.length; tIdx++) {
    const tc = TECHNOLOGY_CATALOGUE[tIdx];
    const tcSlug = slugify(tc.name);
    const dbTc = await db.technologyCategory.upsert({
      where: { slug: tcSlug },
      create: { name: tc.name, slug: tcSlug, description: tc.description, order: tIdx + 1 },
      update: {},
    });
    const existingTechs = await db.technology.count({ where: { categoryId: dbTc.id } });
    if (existingTechs === 0) {
      await db.technology.createMany({
        data: tc.items.map((item, idx) => ({
          name: item.name,
          description: item.description,
          order: idx + 1,
          categoryId: dbTc.id,
        })),
      });
    }
  }

  // 7. Primary Project Inquiry Form definition
  await db.formDefinition.upsert({
    where: { key: "project-inquiry" },
    create: {
      key: "project-inquiry",
      name: "Project Inquiry",
      description: "Primary lead generation form shown across the public site.",
      isActive: true,
      successMessage: settingsDefaults.form.successMessage,
      notifyAdmin: true,
      sendConfirmation: true,
      createLead: true,
      fields: {
        create: [
          { name: "fullName", label: "Full Name", type: "TEXT", required: true, placeholder: "Alex Morgan", order: 1 },
          { name: "email", label: "Email Address", type: "EMAIL", required: true, placeholder: "alex@company.com", order: 2 },
          { name: "phone", label: "Phone Number", type: "PHONE", required: true, placeholder: "+61 400 000 000", order: 3 },
          { name: "serviceId", label: "Required Service", type: "SERVICE_SELECT", required: true, order: 4 },
          { name: "budget", label: "Estimated Project Budget", type: "BUDGET_SELECT", required: true, order: 5 },
          { name: "message", label: "Project Description", type: "TEXTAREA", required: false, placeholder: "Share your goals, timeline, or current website URL...", order: 6 },
        ],
      },
    },
    update: {},
  });

  // 8. Email templates
  for (const [key, tpl] of Object.entries(DEFAULT_TEMPLATES)) {
    await db.emailTemplate.upsert({
      where: { key },
      create: { key, name: tpl.name, subject: tpl.subject, html: tpl.html, text: tpl.text },
      update: {},
    });
  }

  // 9. Legal pages
  const legalPages = [
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      metaTitle: "Privacy Policy | Fezzit Technologies",
      metaDescription: "How Fezzit Technologies collects, uses, and protects information submitted through our website.",
      content: `<h2>1. Who we are</h2>
<p>Fezzit Technologies ("we", "us") provides web development, software engineering, search engine optimisation and automation services to businesses internationally, with a primary focus on Australia and Europe.</p>
<h2>2. Information we collect</h2>
<p>When you submit a project inquiry, we collect your name, email address, phone number, selected service, estimated budget and any project details you choose to share. We also record basic technical context such as the page you submitted from and campaign parameters if present.</p>
<p>If you accept analytics cookies, we collect privacy-conscious first-party usage statistics (page views, anonymous session identifiers, referrer, device category and approximate country) to understand how visitors use our site. We do not sell personal data or run third-party ad trackers.</p>
<h2>3. How we use your information</h2>
<p>We use inquiry details solely to respond to your request, prepare proposals, and manage ongoing client communication. We send transactional confirmation emails via Resend.</p>
<h2>4. Data retention and your rights</h2>
<p>Depending on your jurisdiction (including GDPR in Europe and the Australian Privacy Principles), you may request access to, correction of, or deletion of your personal information at any time by emailing <a href="mailto:developerforhirre@gmail.com">developerforhirre@gmail.com</a>.</p>`,
    },
    {
      slug: "terms-and-conditions",
      title: "Terms & Conditions",
      metaTitle: "Terms & Conditions | Fezzit Technologies",
      metaDescription: "Terms governing the use of the Fezzit Technologies website and project inquiries.",
      content: `<h2>1. Website use</h2>
<p>This website provides general information about Fezzit Technologies and our services. Using this website or submitting an inquiry does not create a binding client relationship until a written proposal or agreement is signed by both parties.</p>
<h2>2. Proposals and pricing</h2>
<p>Any indicative pricing shown on this website is for guidance only. Final scope, deliverables, timelines and fees are confirmed in writing before work begins.</p>
<h2>3. Intellectual property</h2>
<p>All content, brand assets and original code on this website belong to Fezzit Technologies unless otherwise stated. Client project trademarks and logos displayed in our portfolio remain the property of their respective owners.</p>
<h2>4. Limitation of liability</h2>
<p>We take care to keep website information accurate and available, but provide the site on an "as is" basis to the extent permitted by applicable law.</p>
<h2>5. Contact</h2>
<p>Questions about these terms may be sent to <a href="mailto:developerforhirre@gmail.com">developerforhirre@gmail.com</a>.</p>`,
    },
    {
      slug: "cookie-policy",
      title: "Cookie Policy",
      metaTitle: "Cookie Policy | Fezzit Technologies",
      metaDescription: "Information about the strictly necessary and optional first-party analytics cookies used on Fezzit Technologies.",
      content: `<h2>1. What cookies we use</h2>
<p>We keep cookies minimal. We do not load third-party advertising networks or cross-site tracking pixels.</p>
<ul>
<li><strong>Strictly necessary cookies:</strong> Used to remember your cookie consent preference and, on the administration subdomain only, to maintain authenticated admin sessions via HTTP-only cookies.</li>
<li><strong>Optional first-party analytics:</strong> Only enabled if you accept analytics in our cookie banner. Stores an anonymous session identifier so we can measure page views and site performance without collecting personal data.</li>
</ul>
<h2>2. Managing your preference</h2>
<p>You can decline optional analytics in the cookie banner or clear cookies in your browser settings at any time. Declining analytics does not affect any core functionality of this website.</p>`,
    },
  ];

  for (const p of legalPages) {
    await db.page.upsert({
      where: { slug: p.slug },
      create: p,
      update: {},
    });
  }

  // 10. Sample Blog categories & 2 starter articles (honest, educational engineering content)
  const engCat = await db.blogCategory.upsert({
    where: { slug: "engineering" },
    create: { name: "Engineering", slug: "engineering", description: "Web architecture, performance and software craftsmanship." },
    update: {},
  });
  const autoCat = await db.blogCategory.upsert({
    where: { slug: "automation" },
    create: { name: "Automation & SEO", slug: "automation", description: "Workflow automation, CRM systems and technical search visibility." },
    update: {},
  });

  const starterPosts = [
    {
      title: "Why Technical SEO Starts Before the First Line of Code",
      slug: "technical-seo-starts-before-code",
      excerpt: "How URL structure, semantic rendering and Core Web Vitals shape organic growth for businesses targeting Australia and Europe.",
      content: `<p>Search performance is rarely rescued by a plugin installed after launch. The sites that rank consistently in competitive Australian and European markets treat search architecture as an engineering requirement from day one.</p>
<h2>1. Server-rendered HTML and clean URLs</h2>
<p>Search engines crawl and index server-rendered semantic markup reliably. Clean, descriptive slugs, proper heading hierarchy and explicit canonical tags eliminate ambiguity before content even scales.</p>
<h2>2. Structured data that matches reality</h2>
<p>Organization, Service, Breadcrumb and Article JSON-LD help search engines understand what your business offers — provided every claim reflects genuine, visible page content.</p>
<h2>3. Speed as a product feature</h2>
<p>Minimising client-side JavaScript, lazy-loading heavy interactive canvases and serving responsive media keep Largest Contentful Paint and Interaction to Next Paint fast on real mobile connections.</p>`,
      authorName: "Hammad Saif",
      status: "PUBLISHED" as const,
      publishedAt: new Date("2025-03-15T09:00:00Z"),
      readingMinutes: 3,
      categoryId: autoCat.id,
      metaTitle: "Why Technical SEO Starts Before Code | Fezzit Technologies",
      metaDescription: "Practical technical SEO foundations: server rendering, structured data and Core Web Vitals for international websites.",
    },
    {
      title: "Choosing Between n8n, Zapier and Make for Business Automation",
      slug: "choosing-n8n-zapier-make-automation",
      excerpt: "A practical comparison of automation platforms based on workflow complexity, data ownership and long-term cost.",
      content: `<p>Automating lead intake, CRM updates and client onboarding saves hours every week — but picking the wrong platform can leave you with brittle workflows or unexpected task bills.</p>
<h2>Zapier: Fastest for simple SaaS connections</h2>
<p>When you need two or three popular SaaS tools connected quickly with minimal setup, Zapier's integration catalogue is hard to beat. Keep an eye on per-task pricing as volume grows.</p>
<h2>Make.com: Visual control for branching logic</h2>
<p>Make excels when workflows need routers, iterators and structured data transformations while remaining visual for non-engineers to inspect.</p>
<h2>n8n: Full flexibility and data control</h2>
<p>For high-volume operations, custom API orchestration or strict European data-residency requirements, self-hosted n8n provides code-level flexibility with predictable infrastructure costs.</p>`,
      authorName: "Hammad Saif",
      status: "PUBLISHED" as const,
      publishedAt: new Date("2025-04-02T09:00:00Z"),
      readingMinutes: 4,
      categoryId: engCat.id,
      metaTitle: "n8n vs Zapier vs Make for Business Automation | Fezzit",
      metaDescription: "How to choose between n8n, Zapier and Make.com for reliable, cost-effective business workflow automation.",
    },
  ];

  for (const post of starterPosts) {
    await db.blogPost.upsert({
      where: { slug: post.slug },
      create: post,
      update: {},
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
