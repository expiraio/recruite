# Déploiement production — CVthèque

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

Optionnel selon les fonctionnalités : Stripe, Resend, OAuth (LinkedIn, GitHub), Ollama (IA).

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

## Checklist avant mise en production

- [ ] `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` définis
- [ ] `NEXT_PUBLIC_APP_URL` défini si vous voulez des URLs canoniques et OpenGraph corrects
- [ ] `npm run build` exécuté sans erreur
- [ ] Migrations Prisma appliquées
- [ ] Health check configuré sur `/api/health` (et `/api/health?db=1` si besoin)
