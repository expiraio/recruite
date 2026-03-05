# Go to Publish — CVthèque

**One-page guide to publish the app in production.**

---

## 1. Prerequisites

- **Node.js 20+**
- **PostgreSQL** (or compatible: Neon, Supabase, Railway, etc.)
- **Domain** (optional but recommended) with HTTPS

---

## 2. Environment variables

Copy `.env.example` to `.env` and set these **required** values:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/cvtheque` |
| `NEXTAUTH_URL` | Public URL of your app (must be HTTPS in prod) | `https://cvtheque.example.com` |
| `NEXTAUTH_SECRET` | Secret for sessions (generate with `openssl rand -base64 32`) | — |
| `NEXT_PUBLIC_APP_URL` | Same as NEXTAUTH_URL (for SEO & Open Graph) | `https://cvtheque.example.com` |

**Recommended for production:**

| Variable | Description |
|----------|-------------|
| `RESEND_API_KEY` | Sending emails (contact form, password reset, notifications) |
| `RESEND_FROM` | Sender address, e.g. `CVthèque <noreply@yourdomain.com>` |
| `CRON_SECRET` | If you use Vercel crons (reminders, alerts). Generate with `openssl rand -base64 32` |

**Optional:** Stripe (billing), OAuth (GitHub, LinkedIn), Ollama (AI). See `.env.example` and `DEPLOY.md`.

---

## 3. Build & run locally (test before deploy)

```bash
cd recruite/cvtheque
npm ci
npx prisma generate
npx prisma migrate deploy   # apply migrations
npm run build
npm run start
```

Open `http://localhost:3000` (or your `NEXTAUTH_URL`). If the build fails or the app does not start, fix before deploying.

---

## 4. Deploy (e.g. Vercel)

1. **Connect** your Git repo to Vercel (or your platform).
2. **Set environment variables** in the project settings (same as step 2). Do **not** commit `.env` to Git.
3. **Build command:** `npm run build` (or leave default; `prebuild` runs `prisma generate`).
4. **Output:** Next.js (default).
5. **Install command:** `npm ci`

For **Vercel**, add in Project → Settings → Environment Variables:

- `DATABASE_URL`
- `NEXTAUTH_URL` (e.g. `https://your-app.vercel.app`)
- `NEXTAUTH_SECRET`
- `NEXT_PUBLIC_APP_URL` (same as NEXTAUTH_URL)
- `RESEND_API_KEY`, `RESEND_FROM` (if you use email)
- `CRON_SECRET` (if you use crons; see `vercel.json`)

**Database:** Use a hosted PostgreSQL (Neon, Supabase, Railway, etc.), then set `DATABASE_URL` in Vercel.

**Migrations:** Run once against production DB:

```bash
DATABASE_URL="postgresql://..." npx prisma migrate deploy
```

(Or use your platform’s “run command” or a one-off job.)

---

## 5. Post-deploy checklist

- [ ] App loads at `NEXTAUTH_URL` over **HTTPS**
- [ ] **Sign up / Sign in** work (email + optional OAuth)
- [ ] **Password reset** works (needs `RESEND_API_KEY`)
- [ ] **Contact form** sends email (needs Resend)
- [ ] **Health check:** `GET /api/health` → 200, `GET /api/health?db=1` → 200
- [ ] **Crons** (if used): `CRON_SECRET` set; Vercel cron routes protected

---

## 6. Simplified product scope (v1)

To ship a “perfect” minimal version first:

- **Candidates:** Sign up → Complete profile & CV → Browse jobs → Apply → View applications.
- **Recruiters:** Sign up → Create company → Publish offers → View applications → Contact candidates.
- **One main CTA per role** on the dashboard; secondary features (Talent Broker, Deals, Tools) available but not required for first launch.

See **`docs/SIMPLIFIED_SCOPE.md`** for the detailed simplified scope and what to hide or defer.

---

## 7. More details

- **Full deployment guide:** `DEPLOY.md` (versions, health checks, security, crons, Stripe).
- **Stripe billing:** `docs/STRIPE_BILLING_SETUP.md`
- **Environment reference:** `.env.example`

---

## Quick checklist (copy-paste)

```
[ ] DATABASE_URL set (PostgreSQL)
[ ] NEXTAUTH_URL = public HTTPS URL
[ ] NEXTAUTH_SECRET generated
[ ] NEXT_PUBLIC_APP_URL = same as NEXTAUTH_URL
[ ] RESEND_API_KEY + RESEND_FROM (for emails)
[ ] CRON_SECRET (if using Vercel crons)
[ ] npm ci && npx prisma generate && npm run build — OK
[ ] npx prisma migrate deploy — run against prod DB
[ ] HTTPS enabled
[ ] /api/health and /api/health?db=1 return 200
```

Once all are done, the app is ready to publish.
