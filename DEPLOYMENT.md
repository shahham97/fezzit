# Fezzit Technologies — Setup & Deployment Guide

## 1. Architecture Overview
- **Framework:** Next.js 15 (App Router, strict TypeScript, Tailwind CSS v4)
- **3D Experience:** Three.js / React Three Fiber (`ObsidianCoreCanvas`) with hover-only scroll-to-roll & cursor/drag rotation, plus automatic WebGL/reduced-motion static fallback
- **Database:** MySQL-compatible TiDB Cloud via Prisma ORM (`prisma/schema.prisma`)
- **Email:** Resend (`src/lib/email/`) with DB-logged retries and Vercel Cron (`/api/cron/retry-emails`)
- **Host-based Subdomain Routing (`src/middleware.ts`):**
  - Public website: `https://www.fezzit.com` (and `http://localhost:3000` locally)
  - Administration portal: `https://admin.fezzit.com` (and `http://admin.localhost:3000` locally)
  - `/console/*` and `/api/admin/*` return **404** on the public domain.

---

## 2. Local Development
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `AUTH_SECRET`, and `ADMIN_SEED_PASSWORD`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run database migrations and seed initial data:
   ```bash
   npm run db:deploy
   npm run db:seed
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   - Public site: `http://localhost:3000`
   - Admin portal: `http://admin.localhost:3000` (Modern browsers resolve `*.localhost` to `127.0.0.1` automatically; if needed, add `127.0.0.1 admin.localhost` to `C:\Windows\System32\drivers\etc\hosts`.)

---

## 3. Vercel Deployment & Custom Subdomains
1. Push the `fezzit/` repository to GitHub/GitLab and import it in **Vercel**.
2. Add all environment variables from `.env.example` in **Vercel → Project → Settings → Environment Variables**:
   - `DATABASE_URL` (on Linux/Vercel, `?sslaccept=strict` uses the system ISRG Root X1 CA store automatically)
   - `NEXT_PUBLIC_SITE_URL=https://www.fezzit.com`
   - `NEXT_PUBLIC_ADMIN_URL=https://admin.fezzit.com`
   - `ADMIN_HOSTNAMES=admin.fezzit.com`
   - `AUTH_SECRET` (32+ byte random hex)
   - `CRON_SECRET` (random secret for `/api/cron/retry-emails`)
   - `SHOW_SAMPLE_REVIEWS=false`
3. **DNS Configuration (once `fezzit.com` is purchased):**
   Add all three domains in **Vercel → Project → Settings → Domains**:
   - `fezzit.com` → Redirect to `www.fezzit.com` (A record `76.76.21.21` or ALIAS per Vercel instructions)
   - `www.fezzit.com` → CNAME `cname.vercel-dns.com`
   - `admin.fezzit.com` → CNAME `cname.vercel-dns.com`
   Vercel automatically provisions SSL certificates for both `www.fezzit.com` and `admin.fezzit.com`.

---

## 4. Resend Email Activation
1. In **Resend**, add and verify `fezzit.com` (SPF, DKIM, and DMARC DNS records).
2. Set `RESEND_API_KEY`, `RESEND_FROM_EMAIL="Fezzit Technologies <hello@fezzit.com>"`, and `ADMIN_NOTIFICATION_EMAIL="developerforhirre@gmail.com"` in Vercel.
3. Redeploy. Use **Admin → Email & Resend → Send Test** to verify delivery. Any previously skipped/failed emails can be retried from the delivery log.

---

## 5. Creating or Resetting Admin Accounts
Admin registration is disabled publicly. To create or reset the owner account via CLI:
```bash
ADMIN_SEED_EMAIL="developerforhirre@gmail.com" \
ADMIN_SEED_NAME="Hammad Saif" \
ADMIN_SEED_PASSWORD="YourStrong12+CharPassword1" \
npm run admin:create
```
Remove `ADMIN_SEED_PASSWORD` from production environment variables immediately afterward.

---

## 6. Backup & Recovery Strategy
- **Database limits:** Free-tier cloud databases (such as TiDB Cloud Serverless) have finite RU/storage quotas and do not guarantee SLA uptime. Monitor usage in the TiDB Cloud console and upgrade before production traffic scales.
- **Automated logical backups:** Run a scheduled `mysqldump` (via GitHub Actions or a secure workstation) against the TiDB Cloud endpoint with `--ssl-mode=VERIFY_IDENTITY --ssl-ca=prisma/certs/isrgrootx1.pem --single-transaction` and store encrypted dumps in private object storage (e.g., S3/R2) with 30-day retention.
- **Recovery test:** Periodically restore a dump into a scratch database (`fezzit_restore_test`), point a staging deployment at it, and verify row counts across `Service`, `Project`, `FormSubmission`, `Lead`, and `BlogPost`.
- **Media assets:** Uploaded images are stored in the `MediaAsset` table (`LongBlob`), so database backups automatically include uploaded logos, covers, and blog images without relying on ephemeral Vercel filesystems.
