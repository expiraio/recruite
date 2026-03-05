# Project completion roadmap — CVthèque

This document lists what is needed to consider the project **production-ready** and tracks implementation progress.

---

## Next steps (recommended order)

1. **Apply migrations** — Run `npx prisma migrate deploy` then `npx prisma generate`. Pending migrations include: **city** on job offers (SEO `/offres/[id]`), **interests** on candidate profiles (Centres d'intérêt).
2. **Cron jobs** — If you deploy on Vercel, set `CRON_SECRET` in the project env; crons are defined in `vercel.json` (interview reminders hourly; interview-feedback-reminder and candidate-feedback-reminder daily at 10:00; search alerts daily at 9:00).
3. **Emails** — Set `RESEND_API_KEY` in production and test contact form, forgot-password, verify-email.
4. **Stripe** — Test subscription and webhook if billing is enabled.

---

## 1. Prerequisites & setup

### 1.1 Database migrations

- **City on job offers**  
  The schema has an optional `city` field on `JobOffer`. Apply the migration so the column exists and Prisma client matches the DB.

- **Interests on candidate profiles**  
  The schema has `interests String[]` on `CandidateProfile` (Centres d'intérêt). Migration: `20260228000000_add_interests_to_candidate_profile`.

  ```bash
  npx prisma migrate deploy
  # or, if you have drift, run the SQL manually for city:
  # ALTER TABLE "job_offers" ADD COLUMN "city" TEXT;
  # CREATE INDEX "job_offers_city_idx" ON "job_offers"("city");
  # For interests: ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "interests" TEXT[] DEFAULT ARRAY[]::TEXT[];
  npx prisma generate
  ```

- **Migration drift**  
  If `prisma migrate` reports drift (e.g. `cities` / `countries` tables), resolve it (e.g. `prisma migrate resolve` or align migrations with the actual DB) before adding new migrations.

### 1.2 Environment variables

Copy `.env.example` to `.env` and set at least:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXTAUTH_URL` | Yes | App URL (e.g. `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | Yes | `openssl rand -base64 32` |
| `RESEND_API_KEY` | Production | Emails (contact, reminders, alerts). Without it, emails are skipped (logged only). |
| `RESEND_FROM` | Optional | Sender address, e.g. `CVthèque <alerts@yourdomain.com>` |
| `STRIPE_*` | If billing | See `.env.example` and Stripe docs for Pro plans / webhooks |
| `OLLAMA_*` | If AI | Chat, CV parsing, embeddings |

---

## 2. Implementation checklist

### 2.1 Technical (must-fix)

- [ ] **City migration** — Migration applied, `prisma generate` run, `city` used in offres metadata/display where relevant. ✅ generateMetadata on `/offres/[id]` and list/detail UI use `city`; run `npx prisma migrate deploy` then `npx prisma generate` so the column exists.
- **Offres page** — Optional "Ville" filter on `/offres` (sends `city` to `GET /api/job-offers`); works once `city` column exists. ✅ Implemented in `PublicOffersList.tsx`.
- [ ] **Error handling** — Root `error.tsx` and `not-found.tsx` exist; verify they cover critical flows. Add `global-error.tsx` if needed. ✅ `error.tsx`, `not-found.tsx`, and `global-error.tsx` in place.

### 2.2 Features to finalize

- [ ] **Pre-Hire / mini-missions** — Candidat: soumission de rendu; recruteur: consultation des rendus. ✅ Recruiter can list and view submissions via "Voir les rendus" in offer edit (GET `/api/recruiters/job-offers/[id]/missions/[missionId]/submissions` + modal). End-to-end test recommended.
- [ ] **Emails** — Confirm all flows send when `RESEND_API_KEY` is set: contact form, interview reminders (cron), search alerts (cron), forgot-password, verify-email. ✅ Forgot-password and verify-email (on register candidate/recruiter) now call `sendEmail()`; contact and crons already did. Test in production with RESEND configured.
- [ ] **Stripe** — Test subscribe, renew, cancel; webhook updates quotas (e.g. contacts revealed).

### 2.3 Quality & production

- [ ] **Tests** — At least smoke / E2E on: auth, apply to offer, create offer, search candidates. ✅ Vitest: `npm run test` / `npm run test:run`; `src/lib/rate-limit.test.ts` (rate limiter); `src/lib/interests.test.ts` (centres d'intérêt); `src/lib/profile-completeness.test.ts` (calculateProfileCompleteness); `src/lib/matching.test.ts` (skillsScore, experienceScore, locationScore, computeMatch); `src/lib/inclusivity-score.test.ts` (computeInclusivityScore, 9 tests). Add API/E2E tests as needed.
- [ ] **SEO** — Metadata + JSON-LD on main public pages. ✅ Home: metadata + WebSite JSON-LD; Tarifs: metadata + canonical + ItemList/Product JSON-LD; Offres list + Offres [id]: already in place.
- [ ] **Accessibility** — Labels on inputs, focus in modals, contrast. ✅ Dialog: focus trap (Tab cycles inside, Escape closes); Login + Contact: labels with htmlFor; Register: htmlFor + id on all inputs. Remaining: contrast check, other modals/forms if needed.
- [ ] **Security** — Rate limits on auth/contact; validate inputs; protect routes by role. ✅ Contact: rate limit (10/15 min); Forgot-password: 5/15 min; Register (candidate + recruiter): 5/15 min per IP. Validation via Zod on these routes. Dashboard routes protected by session/role in layout.

### 2.4 Optional improvements

- Onboarding (first-time candidat: complete profile / CV; recruteur: company + first offer). ✅ OnboardingBanner on dashboard.
- Empty states with clear CTAs. ✅ SearchCandidatesBlock (Voir mes offres, Conseils recherche IA), OfferApplicationsBlock (Rechercher des candidats, Voir mes offres); FavoritesList, MyApplicationsList, JobOffersList, RecruiterApplicationsList, ConnectionRequestsBlock already had CTAs.
- Mobile check on key flows (offres, search, apply). ✅ Viewport in root layout (device-width, initialScale: 1). Responsive classes on key pages; .min-tap-target (44px) in globals.css. Recommend manual test: offres list/filter, offer detail, apply; recruiter search.

---

## 3. Deployment notes

- **Crons** (Vercel or external):  
  - `GET /api/cron/send-interview-reminders` — runs every hour (24h and 1h reminder windows).  
  - `GET /api/cron/interview-feedback-reminder` — runs daily at 10:00 (rappel aux intervieweurs : déposer le feedback 48h après l'entretien).  
  - `GET /api/cron/candidate-feedback-reminder` — runs daily at 10:00 (rappel au recruteur : envoyer le feedback au candidat 48h après l'entretien).  
  - `GET /api/cron/search-alerts` — runs daily at 9:00.  
  - Set `CRON_SECRET` in env. On Vercel, add it in Project Settings → Environment Variables; Vercel sends it as `Authorization: Bearer <CRON_SECRET>` on each cron request. See `vercel.json` for schedules.

- **Build**  
  `npm run build` must succeed; run `npx prisma generate` before build (e.g. in CI or postinstall). A `prebuild` script runs `prisma generate` before `next build`.

- **Env in production**  
  Set `NEXTAUTH_URL` to the real app URL; set `RESEND_FROM` to a verified domain in Resend.

---

## 4. Quick start (after clone)

```bash
cp .env.example .env
# Edit .env: set DATABASE_URL, NEXTAUTH_URL, NEXTAUTH_SECRET

npm install
npx prisma generate
npx prisma migrate deploy   # or db push for dev
npm run dev
```

Optional: `npx prisma db seed` to populate dev data.

---

## 5. File reference

| Area | Path |
|------|------|
| Public offres list | `src/app/offres/page.tsx`, `src/app/offres/PublicOffersList.tsx` |
| Public offer detail | `src/app/offres/[id]/page.tsx` |
| Job offers API | `src/app/api/job-offers/route.ts`, `src/app/api/job-offers/[id]/route.ts` |
| Recruiter job offer create | `src/app/api/recruiters/job-offers/route.ts` |
| Candidate apply | `src/app/api/candidates/job-offers/[id]/apply/route.ts` |
| Email | `src/lib/email.ts` |
| Migrations | `prisma/migrations/` |
| Env example | `.env.example` |
| Tests | `src/**/*.test.ts`, `vitest.config.ts` — rate-limit, interests, profile-completeness, matching, inclusivity-score |
| Profile / Centres d'intérêt | `src/components/dashboard/ProfileCrudSections.tsx`, `src/lib/interests.ts` |
| Onboarding banner | `src/components/dashboard/OnboardingBanner.tsx` |

---

*Last updated: 2025*
