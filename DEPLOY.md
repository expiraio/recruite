# Déploiement production — CVthèque

> **Pour publier l'app en une page :** voir [PUBLISH.md](./PUBLISH.md) (checklist, variables, étapes).
> Ce fichier détaille la configuration avancée, la santé, la sécurité et les crons.

## Version

Voir `package.json` (`version`). Pour marquer une release déployable :

```bash
npm version patch   # 0.1.0 → 0.1.1
# ou
npm version minor   # 0.1.0 → 0.2.0
```

## Prérequis

- Node.js 20+
- PostgreSQL (ou fournisseur compatible Prisma)
- Variables d’environnement (voir `.env.example`)

## Build production

```bash
npm ci
npx prisma generate
npm run build
```

## Démarrer en production

```bash
npm run start
```

Ou avec un process manager (PM2, systemd, etc.) en exécutant `next start` (port par défaut 3000, ou `PORT`).

## Variables d’environnement production

| Variable | Obligatoire | Description |
|----------|-------------|-------------|
| `DATABASE_URL` | Oui | URL PostgreSQL |
| `NEXTAUTH_URL` | Oui | URL publique de l’app (ex. https://cvtheque.example.com) |
| `NEXTAUTH_SECRET` | Oui | Secret pour les sessions (ex. `openssl rand -base64 32`) |
| `NEXT_PUBLIC_APP_URL` | Recommandé | Même que NEXTAUTH_URL ; utilisé pour métadonnées et OpenGraph |
| `CRON_SECRET` | Si crons Vercel | Secret pour sécuriser les crons (Authorization: Bearer &lt;CRON_SECRET&gt;) ; voir `vercel.json` |
| `RESEND_API_KEY` | Recommandé | Envoi d’emails (contact, rappels, vérification email). Sans clé, les envois sont ignorés (log uniquement). |
| `RESEND_FROM` | Optionnel | Adresse expéditrice (ex. `CVthèque &lt;alerts@votredomaine.com&gt;`) |

Optionnel selon les fonctionnalités : Stripe (facturation), OAuth (AUTH_GITHUB_*, AUTH_LINKEDIN_*), Ollama (IA), Twilio (SMS).

## Santé de l’application

- **Liveness** : `GET /api/health` → 200 si l’app répond.
- **Readiness** (avec DB) : `GET /api/health?db=1` → 200 si PostgreSQL est joignable, 503 sinon.

À utiliser dans vos probes Kubernetes / Docker / load balancer.

## Sécurité

- Headers de sécurité (CSP, HSTS, X-Frame-Options, etc.) sont définis dans `next.config.ts`.
- En production, servir l’app derrière HTTPS (reverse proxy type Caddy, Nginx, ou plateforme type Vercel).

## Base de données

- Migrations : `npx prisma migrate deploy`
- Seed (optionnel, environnements de démo) : `npx prisma db seed`

## Crons (Vercel)

Les crons sont définis dans `vercel.json`. Définir `CRON_SECRET` dans les variables d’environnement du projet. Vercel envoie `Authorization: Bearer <CRON_SECRET>` sur chaque requête cron.

- Rappels entretien : toutes les heures
- Rappels feedback / alertes recherche : quotidien (9h–10h)

## Checklist avant mise en production

- [ ] `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` définis
- [ ] `NEXT_PUBLIC_APP_URL` défini (URL canoniques et OpenGraph)
- [ ] `CRON_SECRET` défini si déploiement Vercel avec crons
- [ ] `RESEND_API_KEY` (et optionnellement `RESEND_FROM`) pour les emails
- [ ] `npm run build` exécuté sans erreur (`npm ci` puis `npx prisma generate` puis `npm run build`)
- [ ] Migrations Prisma appliquées : `npx prisma migrate deploy`
- [ ] Health check configuré sur `/api/health` (liveness) et `/api/health?db=1` (readiness si besoin)
- [ ] HTTPS activé (reverse proxy ou plateforme type Vercel)
