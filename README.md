You are a senior full-stack developer.

Using this package.json:

{
  "name": "cvtheque",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "seed": "prisma db seed"
  },
  "dependencies": {
    "@prisma/adapter-pg": "^7.4.0",
    "@prisma/client": "^7.4.0",
    "@radix-ui/react-slot": "^1.2.4",
    "bcryptjs": "^3.0.3",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^0.574.0",
    "mammoth": "^1.11.0",
    "next": "16.1.6",
    "next-auth": "^5.0.0-beta.30",
    "pdf-parse": "^2.4.5",
    "pg": "^8.18.0",
    "prisma": "^7.4.0",
    "qrcode": "^1.5.4",
    "radix-ui": "^1.4.3",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "react-image-crop": "^11.0.10",
    "recharts": "^3.7.0",
    "sonner": "^2.0.7",
    "speakeasy": "^2.0.0",
    "stripe": "^20.3.1",
    "tailwind-merge": "^3.4.1",
    "tw-animate-css": "^1.4.0",
    "zod": "^4.3.6"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/bcryptjs": "^2.4.6",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "dotenv": "^17.3.1",
    "eslint": "^9",
    "eslint-config-next": "16.1.6",
    "tailwindcss": "^4",
    "tsx": "^4.19.0",
    "typescript": "^5"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}


Using this README:

# Liste Complète des Modules et Fonctionnalités à Implémenter
## CVthèque Tech/IT - Roadmap Détaillée

**→ Voir [docs/PROJECT_COMPLETION.md](docs/PROJECT_COMPLETION.md) pour la checklist de finalisation, le quick start et le déploiement.**

**→ Pour publier l'app en production :** [PUBLISH.md](PUBLISH.md) (checklist, variables d'environnement, étapes). Scope simplifié v1 : [docs/SIMPLIFIED_SCOPE.md](docs/SIMPLIFIED_SCOPE.md).

**Documentation produit :** Spécifications par module dans [docs/features/](docs/features/) ; état d’avancement dans [docs/features/IMPLEMENTATION_STATUS.md](docs/features/IMPLEMENTATION_STATUS.md) ; prochaines étapes et priorités dans [docs/features/NEXT_TO_DEVELOP_AND_IMPROVE.md](docs/features/NEXT_TO_DEVELOP_AND_IMPROVE.md). Voir aussi [CONTRIBUTING.md](CONTRIBUTING.md) pour contribuer.
https://ui.shadcn.com/docs/components
https://tailwindcss.com/
https://nodejs.org/en
https://www.prisma.io/docs
https://nextjs.org/docs


---

## 📋 Table des matières

1. [Structure des Modules](#structure-modules)
2. [Phase 1 - MVP (Mois 1-2)](#phase-1-mvp)
3. [Phase 2 - Features IA Core (Mois 3-4)](#phase-2-ia-core)
4. [Phase 3 - Scale & Optimisation (Mois 5-8)](#phase-3-scale)
5. [Phase 4 - Advanced AI (Mois 9-12)](#phase-4-advanced)
6. [Arborescence Projet](#arborescence-projet)
7. [Checklist par Fonctionnalité](#checklist-fonctionnalites)
8. [Référence LinkedIn – Adaptation CVthèque](#reference-linkedin-cvtheque)

---

## 🏗️ Structure des Modules {#structure-modules}

```
cvtheque-app/
├── frontend/                    # Application Next.js
│   ├── app/                    # App Router Next.js 14
│   ├── components/             # Composants React
│   ├── lib/                    # Utilitaires
│   └── public/                 # Assets statiques
│
├── backend/                     # Services backend
│   ├── api/                    # Routes API
│   ├── services/               # Logique métier
│   ├── models/                 # Modèles de données
│   └── middleware/             # Middlewares
│
├── ai-services/                # Services IA
│   ├── ollama-service/         # Interface Ollama
│   ├── embedding-service/      # Service embeddings
│   ├── cv-parser/              # Parser CV
│   └── matching-engine/        # Moteur matching
│
├── database/                   # Scripts DB
│   ├── migrations/             # Migrations Prisma
│   ├── seeds/                  # Données de test
│   └── schema.prisma           # Schéma DB
│
├── infrastructure/             # Infra & DevOps
│   ├── docker/                 # Dockerfiles
│   ├── monitoring/             # Config monitoring
│   └── scripts/                # Scripts déploiement
│
└── shared/                     # Code partagé
    ├── types/                  # Types TypeScript
    ├── constants/              # Constantes
    └── utils/                  # Utilitaires communs
```

---

## 🎯 PHASE 1 - MVP (Mois 1-2) {#phase-1-mvp}

### MODULE 1: Authentication & User Management

#### 1.1 Authentication Service
**Fichiers à créer:**
```
backend/services/auth/
├── auth.service.ts
├── token.service.ts
├── password.service.ts
└── session.service.ts
```

**Fonctionnalités:**
- [ ] Inscription candidat (email/password)
- [ ] Inscription recruteur (email/password + infos entreprise)
- [ ] Login (email/password)
- [ ] OAuth LinkedIn (candidats & recruteurs)
- [ ] OAuth GitHub (candidats uniquement)
- [ ] Vérification email (token)
- [ ] Réinitialisation mot de passe
- [ ] Génération JWT access token (15min)
- [ ] Génération refresh token (7 jours)
- [ ] Refresh token rotation
- [ ] Logout (invalidation token)
- [ ] 2FA TOTP (optionnel, pour recruteurs)

**API Endpoints:**
```typescript
POST   /api/auth/register/candidate
POST   /api/auth/register/recruiter
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
POST   /api/auth/verify-email
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/auth/oauth/linkedin
GET    /api/auth/oauth/github
POST   /api/auth/2fa/enable
POST   /api/auth/2fa/verify
```

#### 1.2 User Management
**Fichiers à créer:**
```
backend/services/user/
├── user.service.ts
├── profile.service.ts
└── preferences.service.ts
```

**Fonctionnalités:**
- [ ] Récupération profil utilisateur
- [ ] Mise à jour profil
- [ ] Upload photo de profil
- [ ] Gestion préférences (notifications, langue, etc.)
- [ ] Suppression compte (soft delete)
- [ ] Export données RGPD (portabilité)
- [ ] Liste utilisateurs (admin)

**API Endpoints:**
```typescript
GET    /api/users/me
PATCH  /api/users/me
DELETE /api/users/me
POST   /api/users/me/avatar
GET    /api/users/me/preferences
PATCH  /api/users/me/preferences
GET    /api/users/me/export-data  // RGPD
```

---

### MODULE 2: Candidate Profile Management

#### 2.1 Profile Service
**Fichiers à créer:**
```
backend/services/candidate/
├── profile.service.ts
├── experience.service.ts
├── education.service.ts
├── skill.service.ts
├── certification.service.ts
└── project.service.ts
```

**Fonctionnalités:**

**Profil principal:**
- [ ] Création profil candidat
- [ ] Édition informations personnelles
- [ ] Mise à jour disponibilité
- [ ] Définition salaire souhaité
- [ ] Préférences de travail (remote, hybrid, onsite)
- [ ] Calcul score complétude profil (0-100%)
- [ ] Génération URL profil public
- [ ] Mode profil privé/public

**Expériences:**
- [ ] Ajout expérience professionnelle
- [ ] Édition expérience
- [ ] Suppression expérience
- [ ] Réorganisation ordre (drag & drop)
- [ ] Marquer expérience actuelle
- [ ] Calcul durée expérience automatique

**Formation:**
- [ ] Ajout formation
- [ ] Édition formation
- [ ] Suppression formation
- [ ] Marquer formation en cours

**Compétences:**
- [ ] Ajout compétence manuelle
- [ ] Suppression compétence
- [ ] Définition niveau (beginner/intermediate/advanced/expert)
- [ ] Définition années d'expérience par compétence
- [ ] Marquer compétences principales (top 5-8)
- [ ] Auto-suggestion compétences

**Certifications:**
- [ ] Ajout certification
- [ ] Édition certification
- [ ] Suppression certification
- [ ] Upload document certification

**Projets:**
- [ ] Ajout projet
- [ ] Édition projet
- [ ] Suppression projet
- [ ] Upload screenshots/images
- [ ] Liens GitHub/démo

**API Endpoints:**
```typescript
// Profile
GET    /api/candidates/profile
PATCH  /api/candidates/profile
GET    /api/candidates/:id/public-profile

// Experiences
GET    /api/candidates/experiences
POST   /api/candidates/experiences
PATCH  /api/candidates/experiences/:id
DELETE /api/candidates/experiences/:id

// Education
GET    /api/candidates/education
POST   /api/candidates/education
PATCH  /api/candidates/education/:id
DELETE /api/candidates/education/:id

// Skills
GET    /api/candidates/skills
POST   /api/candidates/skills
DELETE /api/candidates/skills/:id
PATCH  /api/candidates/skills/:id

// Certifications
GET    /api/candidates/certifications
POST   /api/candidates/certifications
PATCH  /api/candidates/certifications/:id
DELETE /api/candidates/certifications/:id

// Projects
GET    /api/candidates/projects
POST   /api/candidates/projects
PATCH  /api/candidates/projects/:id
DELETE /api/candidates/projects/:id
```

#### 2.2 CV Upload & Parsing
**Fichiers à créer:**
```
ai-services/cv-parser/
├── parser.service.ts
├── extractor.service.ts
├── normalizer.service.ts
└── validator.service.ts
```

**Fonctionnalités:**
- [ ] Upload CV (PDF, DOCX max 5MB)
- [ ] Validation format et taille
- [ ] Scan antivirus (ClamAV)
- [ ] Stockage sécurisé MinIO
- [ ] Extraction texte du PDF (pdf-parse)
- [ ] Extraction texte du DOCX (mammoth)
- [ ] Parsing IA avec Ollama (Llama 3.1)
- [ ] Extraction informations structurées:
  - [ ] Informations personnelles
  - [ ] Résumé professionnel
  - [ ] Compétences techniques
  - [ ] Expériences professionnelles
  - [ ] Formation
  - [ ] Certifications
  - [ ] Projets
  - [ ] Langues
- [ ] Normalisation compétences (React.js → React)
- [ ] Détection niveau compétences
- [ ] Pré-remplissage profil
- [ ] Notification parsing terminé
- [ ] Gestion erreurs parsing
- [ ] Retry automatique si échec

**API Endpoints:**
```typescript
POST   /api/candidates/upload-cv
GET    /api/candidates/cv-parsing-status/:jobId
GET    /api/candidates/download-cv
DELETE /api/candidates/cv
POST   /api/candidates/replace-cv
```

**Jobs asynchrones:**
```typescript
// Bull Queue
Queue: cv-parsing-queue
Jobs:
  - parse-cv
  - extract-text
  - analyze-with-ai
  - update-profile
  - generate-embeddings
```

---

### MODULE 3: Recruiter Dashboard

#### 3.1 Company Management
**Fichiers à créer:**
```
backend/services/recruiter/
├── company.service.ts
├── team.service.ts
└── billing.service.ts
```

**Fonctionnalités:**
- [ ] Création profil entreprise
- [ ] Édition infos entreprise (nom, site, secteur, taille)
- [ ] Upload logo entreprise
- [ ] Description entreprise
- [ ] Gestion équipe (invitations)
- [ ] Gestion rôles équipe (admin, member)
- [ ] Informations facturation
- [ ] Historique factures

**API Endpoints:**
```typescript
GET    /api/recruiter/company
PATCH  /api/recruiter/company
POST   /api/recruiter/company/logo
GET    /api/recruiter/team
POST   /api/recruiter/team/invite
DELETE /api/recruiter/team/:memberId
GET    /api/recruiter/billing
GET    /api/recruiter/billing/invoices
```

#### 3.2 Candidate Search
**Fichiers à créer:**
```
backend/services/search/
├── search.service.ts
├── filter.service.ts
├── facet.service.ts
└── save-search.service.ts
```

**Fonctionnalités:**

**Recherche basique:**
- [ ] Recherche full-text (PostgreSQL)
- [ ] Filtres compétences (AND/OR)
- [ ] Filtre années d'expérience (min/max)
- [ ] Filtre localisation
- [ ] Filtre disponibilité
- [ ] Filtre mode travail (remote/hybrid/onsite)
- [ ] Filtre salaire (min/max)
- [ ] Tri par pertinence/expérience/date

**Recherche avancée:**
- [ ] Compétences obligatoires (must have)
- [ ] Compétences souhaitées (nice to have)
- [ ] Exclusion de compétences
- [ ] Recherche par mots-clés multiples
- [ ] Opérateurs booléens (AND, OR, NOT)
- [ ] Recherche par entreprise passée

**Résultats:**
- [ ] Pagination
- [ ] Facettes (agrégations):
  - [ ] Top compétences
  - [ ] Localisations
  - [ ] Niveaux expérience
  - [ ] Disponibilités
- [ ] Preview profil candidat
- [ ] Contact masqué (email/phone)
- [ ] Indicateur "Déjà contacté"

**Recherches sauvegardées:**
- [ ] Sauvegarder recherche
- [ ] Lister recherches sauvegardées
- [ ] Éditer recherche sauvegardée
- [ ] Supprimer recherche sauvegardée
- [ ] Alertes email (nouveau candidat match)
- [ ] Fréquence alertes (instantané/quotidien/hebdo)

**API Endpoints:**
```typescript
POST   /api/recruiter/search
GET    /api/recruiter/search/facets
POST   /api/recruiter/saved-searches
GET    /api/recruiter/saved-searches
PATCH  /api/recruiter/saved-searches/:id
DELETE /api/recruiter/saved-searches/:id
POST   /api/recruiter/saved-searches/:id/alert
```

#### 3.3 Candidate Viewing & Contact
**Fichiers à créer:**
```
backend/services/recruiter/
├── view.service.ts
├── contact.service.ts
├── favorite.service.ts
└── usage.service.ts
```

**Fonctionnalités:**

**Visualisation candidats:**
- [ ] Voir profil candidat complet
- [ ] Tracking vues (analytics)
- [ ] Historique candidats vus
- [ ] Temps passé sur profil
- [ ] Sections consultées

**Révélation contact:**
- [ ] Révéler email (consomme crédit)
- [ ] Révéler téléphone (consomme crédit)
- [ ] Déduplication (pas de double charge)
- [ ] Vérification crédits restants
- [ ] Notification candidat (optionnel)
- [ ] Historique contacts révélés

**Favoris & organisation:**
- [ ] Ajouter aux favoris
- [ ] Retirer des favoris
- [ ] Notes privées sur candidat
- [ ] Tags personnalisés
- [ ] Listes de candidats (shortlists)
- [ ] Export liste (CSV)

**Gestion crédits:**
- [ ] Affichage crédits restants
- [ ] Limite mensuelle selon plan
- [ ] Reset crédits chaque mois
- [ ] Historique consommation
- [ ] Alertes seuils (80%, 90%, 100%)

**API Endpoints:**
```typescript
GET    /api/recruiter/candidates/:id
POST   /api/recruiter/candidates/:id/reveal-contact
GET    /api/recruiter/viewed-candidates
POST   /api/recruiter/favorites/:candidateId
DELETE /api/recruiter/favorites/:candidateId
GET    /api/recruiter/favorites
PATCH  /api/recruiter/favorites/:candidateId/notes
GET    /api/recruiter/usage
GET    /api/recruiter/contacted-candidates
```

---

### MODULE 4: Subscription & Billing

#### 4.1 Subscription Service
**Fichiers à créer:**
```
backend/services/billing/
├── subscription.service.ts
├── plan.service.ts
├── invoice.service.ts
└── webhook.service.ts
```

**Fonctionnalités:**

**Gestion abonnements:**
- [ ] Affichage plans disponibles (Starter/Pro/Enterprise)
- [ ] Souscription plan (Stripe Checkout)
- [ ] Période d'essai 14 jours
- [ ] Mise à niveau plan (upgrade)
- [ ] Rétrogradation plan (downgrade)
- [ ] Annulation abonnement
- [ ] Réactivation abonnement
- [ ] Affichage statut abonnement
- [ ] Prochaine date de renouvellement

**Facturation:**
- [ ] Génération factures automatiques
- [ ] Envoi factures par email
- [ ] Téléchargement factures PDF
- [ ] Historique paiements
- [ ] Gestion moyens de paiement
- [ ] Mise à jour carte bancaire
- [ ] Gestion échec paiement (grace period)
- [ ] Relances automatiques

**Webhooks Stripe:**
- [ ] `checkout.session.completed` → Activer abonnement
- [ ] `customer.subscription.created` → Créer subscription
- [ ] `customer.subscription.updated` → Mettre à jour
- [ ] `customer.subscription.deleted` → Désactiver
- [ ] `invoice.payment_succeeded` → Confirmer paiement
- [ ] `invoice.payment_failed` → Gérer échec
- [ ] `customer.updated` → Sync données client

**API Endpoints:**
```typescript
GET    /api/billing/plans
POST   /api/billing/subscribe
POST   /api/billing/upgrade
POST   /api/billing/downgrade
POST   /api/billing/cancel
POST   /api/billing/reactivate
GET    /api/billing/subscription
GET    /api/billing/invoices
GET    /api/billing/invoices/:id/download
POST   /api/billing/payment-method
GET    /api/billing/payment-methods
POST   /api/webhooks/stripe
```

#### 4.2 Usage Tracking
**Fichiers à créer:**
```
backend/services/usage/
├── tracker.service.ts
├── limiter.service.ts
└── analytics.service.ts
```

**Fonctionnalités:**
- [ ] Tracking contacts révélés
- [ ] Tracking recherches effectuées
- [ ] Tracking vues de profils
- [ ] Calcul consommation mensuelle
- [ ] Reset compteurs mensuels
- [ ] Alertes limites approchées
- [ ] Blocage si limite atteinte
- [ ] Stats d'utilisation (dashboard)

---

### MODULE 5: RGPD & Data Management

#### 5.1 RGPD Compliance
**Fichiers à créer:**
```
backend/services/gdpr/
├── consent.service.ts
├── data-export.service.ts
├── data-deletion.service.ts
└── retention.service.ts
```

**Fonctionnalités:**

**Consentement:**
- [ ] Modal consentement inscription
- [ ] Versioning consentements
- [ ] Opt-in/opt-out marketing
- [ ] Historique consentements
- [ ] Modification consentements

**Droits utilisateurs:**
- [ ] Droit d'accès (export données)
- [ ] Droit de rectification
- [ ] Droit à l'oubli (suppression)
- [ ] Droit à la portabilité (export JSON)
- [ ] Droit d'opposition

**Gestion données:**
- [ ] Soft delete (30 jours rétention)
- [ ] Anonymisation données (90 jours)
- [ ] Suppression définitive
- [ ] Nettoyage données expirées (cron)
- [ ] Notification 1 mois avant expiration
- [ ] Rappel annuel renouvellement consentement

**API Endpoints:**
```typescript
POST   /api/gdpr/consent
GET    /api/gdpr/consent
PATCH  /api/gdpr/consent
GET    /api/gdpr/export-data
POST   /api/gdpr/delete-account
POST   /api/gdpr/object-processing
GET    /api/gdpr/data-retention
```

#### 5.2 Activity Logging
**Fichiers à créer:**
```
backend/services/audit/
├── logger.service.ts
└── audit-log.service.ts
```

**Fonctionnalités:**
- [ ] Log toutes actions sensibles
- [ ] Log accès profils candidats
- [ ] Log révélations contacts
- [ ] Log modifications données
- [ ] Log tentatives authentification
- [ ] Log exports de données
- [ ] Rétention logs 1 an minimum
- [ ] Recherche dans logs (admin)

---

### MODULE 6: Frontend Components

#### 6.1 Shared Components
**Fichiers à créer:**
```
frontend/components/ui/
├── button.tsx
├── input.tsx
├── select.tsx
├── checkbox.tsx
├── radio.tsx
├── textarea.tsx
├── modal.tsx
├── toast.tsx
├── dropdown.tsx
├── tabs.tsx
├── accordion.tsx
├── tooltip.tsx
├── badge.tsx
├── avatar.tsx
├── card.tsx
├── table.tsx
├── pagination.tsx
└── loader.tsx
```

#### 6.2 Authentication Pages
**Fichiers à créer:**
```
frontend/app/(auth)/
├── login/page.tsx
├── register/
│   ├── candidate/page.tsx
│   └── recruiter/page.tsx
├── verify-email/page.tsx
├── forgot-password/page.tsx
└── reset-password/page.tsx
```

**Composants:**
- [ ] Formulaire login
- [ ] Formulaire inscription candidat
- [ ] Formulaire inscription recruteur
- [ ] Boutons OAuth (LinkedIn, GitHub)
- [ ] Vérification email
- [ ] Mot de passe oublié
- [ ] Réinitialisation mot de passe
- [ ] Indicateur force mot de passe

#### 6.3 Candidate Dashboard
**Fichiers à créer:**
```
frontend/app/(candidate)/
├── dashboard/page.tsx
├── profile/
│   ├── page.tsx
│   ├── edit/page.tsx
│   └── preview/page.tsx
├── cv/
│   ├── upload/page.tsx
│   └── parsing-status/page.tsx
├── settings/page.tsx
└── analytics/page.tsx
```

**Composants:**
- [ ] Dashboard overview (stats) (complétude profil, CV déposé; recruteur: candidats actifs, recherches sauvegardées, favoris)
- [ ] Formulaire édition profil
- [ ] Uploader CV (drag & drop)
- [ ] Statut parsing CV (progress bar)
- [ ] Gestion expériences (CRUD)
- [ ] Gestion formation (CRUD)
- [ ] Gestion compétences (tags)
- [ ] Gestion certifications (CRUD)
- [ ] Gestion projets (CRUD)
- [ ] Preview profil public
- [ ] Barre de complétude profil
- [ ] Suggestions amélioration profil
- [ ] Analytics (vues profil, contacts)

#### 6.4 Recruiter Dashboard
**Fichiers à créer:**
```
frontend/app/(recruiter)/
├── dashboard/page.tsx
├── search/
│   ├── page.tsx
│   └── saved/page.tsx
├── candidates/
│   ├── [id]/page.tsx
│   ├── favorites/page.tsx
│   └── contacted/page.tsx
├── company/page.tsx
├── team/page.tsx
├── billing/page.tsx
└── settings/page.tsx
```

**Composants:**
- [ ] Dashboard stats (recherches sauvegardées, favoris, candidats actifs; cartes cliquables vers /search et /favorites)
- [ ] Barre de recherche avancée
- [ ] Filtres recherche (sidebar)
- [ ] Facettes (tags cliquables)
- [ ] Grille résultats candidats
- [ ] Carte candidat (preview)
- [ ] Page détail candidat
- [ ] Bouton révéler contact (avec confirmation)
- [ ] Indicateur crédits restants (dashboard recruteur: contacts ce mois)
- [ ] Bouton favoris (cœur)
- [ ] Notes privées (textarea)
- [ ] Tags personnalisés
- [ ] Liste favoris
- [ ] Liste candidats contactés
- [ ] Recherches sauvegardées
- [ ] Configuration alertes
- [ ] Profil entreprise
- [ ] Gestion équipe
- [ ] Plans & facturation
- [ ] Historique factures

#### 6.5 Admin Dashboard
**Fichiers à créer:**
```
frontend/app/(admin)/
├── dashboard/page.tsx
├── users/page.tsx
├── candidates/page.tsx
├── recruiters/page.tsx
├── companies/page.tsx
├── subscriptions/page.tsx
├── analytics/page.tsx
└── settings/page.tsx
```

**Composants:**
- [ ] Métriques globales
- [ ] Graphiques (inscriptions, MRR, churn)
- [ ] Liste utilisateurs (filtres, recherche)
- [ ] Actions modération (suspendre, bannir)
- [ ] Logs d'activité
- [ ] Configuration système
- [ ] Gestion skills (ajouter, normaliser)

---

## 🤖 PHASE 2 - Features IA Core (Mois 3-4) {#phase-2-ia-core}

### MODULE 7: AI Matching Engine

#### 7.1 Matching Service
**Fichiers à créer:**
```
ai-services/matching-engine/
├── matcher.service.ts
├── scorer.service.ts
├── semantic-search.service.ts
└── ranking.service.ts
```

**Fonctionnalités:**

**Matching multi-critères:**
- [ ] Matching compétences (poids: 35%)
- [ ] Matching expérience (poids: 25%)
- [ ] Matching localisation (poids: 15%)
- [ ] Matching salaire (poids: 10%)
- [ ] Matching disponibilité (poids: 5%)
- [ ] Matching culture fit (poids: 10%)
- [ ] Score global pondéré (0-100)

**Scoring détaillé:**
- [ ] Calcul similarité compétences sémantiques
- [ ] Calcul score expérience
- [ ] Calcul distance géographique
- [ ] Calcul compatibilité salaire
- [ ] Calcul urgence/disponibilité
- [ ] Génération explication IA du score
- [ ] Points forts candidat
- [ ] Points de vigilance
- [ ] Recommandations

**Cache & optimisation:**
- [ ] Cache des scores (Redis, TTL 1h)
- [ ] Pré-calcul scores recherches fréquentes
- [ ] Invalidation cache lors update profil
- [ ] Batch scoring pour listes

**API Endpoints:**
```typescript
POST   /api/matching/score
POST   /api/matching/batch-score
GET    /api/matching/explanation/:candidateId/:jobId
POST   /api/matching/search-semantic
```

#### 7.2 Semantic Search with Embeddings
**Fichiers à créer:**
```
ai-services/embedding-service/
├── embedder.service.ts
├── vector-search.service.ts
└── similarity.service.ts
```

**Fonctionnalités:**

**Génération embeddings:**
- [ ] Embedding profil complet (384 dimensions)
- [ ] Embedding compétences (384 dimensions)
- [ ] Embedding expériences (384 dimensions)
- [ ] Stockage pgvector
- [ ] Index HNSW pour performance
- [ ] Batch embedding (100 profils/batch)
- [ ] Queue pour embedding asynchrone

**Recherche vectorielle:**
- [ ] Recherche similarité cosine
- [ ] Recherche K nearest neighbors
- [ ] Filtres combinés (vector + SQL)
- [ ] Threshold similarité (>0.7)
- [ ] Ranking hybride (vector + lexical)

**Mise à jour embeddings:**
- [ ] Régénération automatique à chaque update profil
- [ ] Queue avec retry
- [ ] Versioning embeddings
- [ ] Backup embeddings

**API Endpoints:**
```typescript
POST   /api/embeddings/generate/:candidateId
POST   /api/embeddings/search
GET    /api/embeddings/similar/:candidateId
POST   /api/embeddings/batch-generate
```

---

### MODULE 8: AI Content Generation

#### 8.1 Profile Enhancement
**Fichiers à créer:**
```
ai-services/content-generation/
├── summary-generator.service.ts
├── description-enhancer.service.ts
└── skills-analyzer.service.ts
```

**Fonctionnalités:**

**Génération résumé professionnel:**
- [ ] Analyse profil complet
- [ ] Génération résumé percutant (150-200 mots)
- [ ] Ton professionnel et engageant
- [ ] Personnalisé selon expérience
- [ ] Mise en avant compétences clés
- [ ] Sauvegarde auto dans profil
- [ ] Possibilité régénération

**Amélioration descriptions:**
- [ ] Réécriture descriptions expériences
- [ ] Orientation résultats/impact
- [ ] Quantification quand possible
- [ ] Suggestions verbes d'action
- [ ] Mise en forme bullet points
- [ ] Preview avant/après

**Analyse compétences:**
- [ ] Extraction compétences depuis texte libre
- [ ] Normalisation noms compétences
- [ ] Détection niveau automatique
- [ ] Suggestion compétences connexes
- [ ] Détection compétences manquantes
- [ ] Tendances marché

**API Endpoints:**
```typescript
POST   /api/ai/generate-summary/:candidateId
POST   /api/ai/enhance-description
POST   /api/ai/analyze-skills
POST   /api/ai/suggest-skills/:candidateId
POST   /api/ai/normalize-skill
```

#### 8.2 Smart Recommendations
**Fichiers à créer:**
```
ai-services/recommendations/
├── skill-recommender.service.ts
├── certification-recommender.service.ts
└── gap-analyzer.service.ts
```

**Fonctionnalités:**

**Recommandations compétences:**
- [ ] Analyse profil vs marché
- [ ] Top 5 compétences complémentaires
- [ ] Justification de chaque recommandation
- [ ] Priorité (haute/moyenne/basse)
- [ ] Ressources d'apprentissage
- [ ] Estimation temps apprentissage

**Recommandations certifications:**
- [ ] Top 3 certifications pertinentes
- [ ] Coût estimé
- [ ] Durée préparation
- [ ] Retour sur investissement
- [ ] Liens organismes certificateurs

**Recommandations soft skills:**
- [ ] Analyse lacunes soft skills
- [ ] Top 3 soft skills à développer
- [ ] Conseils développement

**API Endpoints:**
```typescript
GET    /api/recommendations/skills/:candidateId
GET    /api/recommendations/certifications/:candidateId
GET    /api/recommendations/soft-skills/:candidateId
GET    /api/recommendations/gap-analysis/:candidateId
```

---

### MODULE 9: Analytics & Insights

#### 9.1 Candidate Analytics
**Fichiers à créer:**
```
backend/services/analytics/
├── candidate-analytics.service.ts
├── recruiter-analytics.service.ts
└── platform-analytics.service.ts
```

**Fonctionnalités:**

**Analytics candidats:**
- [ ] Nombre de vues profil
- [ ] Évolution vues (graphique)
- [ ] Nombre de recruteurs ayant vu
- [ ] Top entreprises intéressées
- [ ] Taux de complétude profil
- [ ] Score visibilité (0-100)
- [ ] Suggestions amélioration
- [ ] Benchmark vs profils similaires

**Analytics recruteurs:**
- [ ] Nombre recherches effectuées
- [ ] Top compétences recherchées
- [ ] Taux conversion recherche→vue→contact
- [ ] Temps moyen avant contact
- [ ] Crédits consommés
- [ ] ROI abonnement estimé
- [ ] Benchmark vs secteur

**API Endpoints:**
```typescript
GET    /api/analytics/candidate/views
GET    /api/analytics/candidate/profile-score
GET    /api/analytics/candidate/suggestions
GET    /api/analytics/recruiter/usage
GET    /api/analytics/recruiter/performance
GET    /api/analytics/recruiter/benchmark
```

#### 9.2 Platform-wide Insights
**Fichiers à créer:**
```
backend/services/insights/
├── market-trends.service.ts
├── skill-demand.service.ts
└── salary-insights.service.ts
```

**Fonctionnalités:**

**Tendances marché:**
- [ ] Top 10 compétences en croissance
- [ ] Top 5 compétences en déclin
- [ ] Technologies émergentes
- [ ] Prédictions 6-12 mois
- [ ] Mise à jour mensuelle

**Demande compétences:**
- [ ] Compétences les plus recherchées
- [ ] Évolution demande par compétence
- [ ] Pénurie de talents (offre/demande)
- [ ] Compétences complémentaires

**Insights salaires:**
- [ ] Salaire médian par stack
- [ ] Évolution salaires
- [ ] Salaires par région
- [ ] Salaires par expérience

**API Endpoints:**
```typescript
GET    /api/insights/market-trends
GET    /api/insights/skill-demand
GET    /api/insights/salary-insights
GET    /api/insights/tech-report
```

---

## 🚀 PHASE 3 - Scale & Optimisation (Mois 5-8) {#phase-3-scale}

### MODULE 10: AI Chatbot

#### 10.1 Candidate Chatbot
**Fichiers à créer:**
```
ai-services/chatbot/
├── candidate-bot.service.ts
├── recruiter-bot.service.ts
├── context-manager.service.ts
└── response-generator.service.ts
```

**Fonctionnalités:**

**Assistant candidat:**
- [ ] Conseils optimisation profil
- [ ] Suggestions compétences
- [ ] Aide rédaction CV/résumés
- [ ] Tips entretiens tech
- [ ] Recommandations certifications
- [ ] Réponses questions carrière
- [ ] Historique conversations
- [ ] Context awareness

**Interface chat:**
- [ ] Widget chat (bottom-right)
- [ ] Suggestions questions fréquentes
- [ ] Typing indicators
- [ ] Markdown support
- [ ] Code highlighting (pour conseils tech)
- [ ] Export conversation

**API Endpoints:**
```typescript
POST   /api/chatbot/candidate/message
GET    /api/chatbot/candidate/history
DELETE /api/chatbot/candidate/history
POST   /api/chatbot/candidate/feedback
```

#### 10.2 Recruiter Chatbot
**Fichiers à créer:**
```
ai-services/chatbot/
├── search-assistant.service.ts
└── query-parser.service.ts
```

**Fonctionnalités:**

**Assistant recruteur:**
- [ ] Recherche en langage naturel
  - Exemple: "cherche dev React senior Paris"
- [ ] Parsing requête en filtres structurés
- [ ] Suggestions affinage recherche
- [ ] Explication matching candidats
- [ ] Conseils stratégie sourcing
- [ ] Benchmarking salaires
- [ ] Tool calling (recherche, détails candidat)

**API Endpoints:**
```typescript
POST   /api/chatbot/recruiter/message
POST   /api/chatbot/recruiter/search-nl
GET    /api/chatbot/recruiter/history
```

---

### MODULE 11: External Integrations

#### 11.1 LinkedIn Integration
**Fichiers à créer:**
```
backend/services/integrations/
├── linkedin.service.ts
├── github.service.ts
└── calendar.service.ts
```

**Fonctionnalités:**

**Import LinkedIn:**
- [ ] OAuth LinkedIn
- [ ] Import profil complet
- [ ] Import expériences
- [ ] Import compétences avec endorsements
- [ ] Import formation
- [ ] Import certifications
- [ ] Import photo de profil
- [ ] Mapping automatique données
- [ ] Résolution conflits (user choice)

**Enrichissement continu:**
- [ ] Sync périodique (optionnel)
- [ ] Détection changements
- [ ] Notification mises à jour

**API Endpoints:**
```typescript
GET    /api/integrations/linkedin/auth
POST   /api/integrations/linkedin/import
POST   /api/integrations/linkedin/sync
```

#### 11.2 GitHub Integration
**Fichiers à créer:**
```
backend/services/integrations/github.service.ts
```

**Fonctionnalités:**

**Analyse GitHub:**
- [ ] OAuth GitHub
- [ ] Liste repositories publics
- [ ] Analyse langages utilisés
- [ ] Calcul % utilisation par langage
- [ ] Détection frameworks/technologies
- [ ] Niveau d'activité (commits/mois)
- [ ] Stars/forks repositories
- [ ] Import projets intéressants
- [ ] Génération score GitHub (0-100)

**API Endpoints:**
```typescript
GET    /api/integrations/github/auth
POST   /api/integrations/github/analyze
POST   /api/integrations/github/import-projects
GET    /api/integrations/github/stats/:username
```

#### 11.3 Calendar Integration
**Fichiers à créer:**
```
backend/services/calendar/
├── google-calendar.service.ts
├── outlook-calendar.service.ts
└── scheduling.service.ts
```

**Fonctionnalités:**

**Programmation entretiens:**
- [ ] Connexion Google Calendar
- [ ] Connexion Outlook Calendar
- [ ] Affichage disponibilités
- [ ] Proposition créneaux
- [ ] Envoi invitation calendrier
- [ ] Rappels automatiques
- [ ] Gestion annulations/reports

**API Endpoints:**
```typescript
GET    /api/calendar/google/auth
GET    /api/calendar/outlook/auth
GET    /api/calendar/availability
POST   /api/calendar/schedule-interview
POST   /api/calendar/cancel-interview
```

---

### MODULE 12: API & Webhooks (Enterprise)

#### 12.1 Public REST API
**Fichiers à créer:**
```
backend/api/v1/
├── candidates.controller.ts
├── search.controller.ts
├── webhooks.controller.ts
└── middleware/
    ├── api-auth.middleware.ts
    └── rate-limit.middleware.ts
```

**Fonctionnalités:**

**API publique (Enterprise plan):**
- [ ] Génération API keys
- [ ] Rotation API keys
- [ ] Rate limiting (1000 req/min)
- [ ] Authentication Bearer token
- [ ] Search candidates endpoint
- [ ] Get candidate details endpoint
- [ ] Reveal contact endpoint
- [ ] Usage tracking endpoint (GET /api/recruiters/usage: contactsUsedThisMonth, monthlyContactLimit)
- [ ] Documentation OpenAPI/Swagger

**Webhooks:**
- [ ] Enregistrement webhook URLs
- [ ] Validation webhook signature
- [ ] Events:
  - [ ] candidate.created
  - [ ] candidate.updated
  - [ ] candidate.profile_completed
  - [ ] new_match_found
- [ ] Retry automatique (3 attempts)
- [ ] Logs webhooks
- [ ] Test webhooks (sandbox)

**API Endpoints:**
```typescript
// API Management
POST   /api/v1/keys
GET    /api/v1/keys
DELETE /api/v1/keys/:id
POST   /api/v1/keys/:id/rotate

// API Usage
POST   /api/v1/candidates/search
GET    /api/v1/candidates/:id
POST   /api/v1/candidates/:id/reveal-contact
GET    /api/v1/usage

// Webhooks
POST   /api/v1/webhooks
GET    /api/v1/webhooks
DELETE /api/v1/webhooks/:id
POST   /api/v1/webhooks/:id/test
GET    /api/v1/webhooks/logs
```

#### 12.2 ATS Integrations
**Fichiers à créer:**
```
backend/services/integrations/ats/
├── lever.service.ts
├── greenhouse.service.ts
├── workable.service.ts
└── webhook-handler.service.ts
```

**Fonctionnalités:**

**Intégrations ATS:**
- [ ] Export candidat vers Lever
- [ ] Export candidat vers Greenhouse
- [ ] Export candidat vers Workable
- [ ] Sync bidirectionnelle (webhook)
- [ ] Mapping champs personnalisés
- [ ] Logs intégrations

**API Endpoints:**
```typescript
POST   /api/integrations/ats/lever/export
POST   /api/integrations/ats/greenhouse/export
POST   /api/integrations/ats/workable/export
POST   /api/integrations/ats/:provider/webhook
GET    /api/integrations/ats/logs
```

---

## 🎨 PHASE 4 - Advanced AI & Polish (Mois 9-12) {#phase-4-advanced}

### MODULE 13: Advanced ML Features

#### 13.1 Hiring Success Prediction
**Fichiers à créer:**
```
ai-services/ml-models/
├── hiring-predictor.service.ts
├── model-trainer.service.ts
└── feature-engineering.service.ts
```

**Fonctionnalités:**

**Modèle prédictif:**
- [ ] Feature engineering:
  - [ ] Matching scores breakdown
  - [ ] Profile completeness
  - [ ] Response time patterns
  - [ ] Previous job tenure
  - [ ] Skills proficiency
  - [ ] Years of experience
- [ ] Training dataset management
- [ ] Model training (XGBoost/Neural Network)
- [ ] Model evaluation (accuracy, precision, recall)
- [ ] A/B testing nouveaux modèles
- [ ] Model versioning
- [ ] Serving modèle en production

**Prédictions:**
- [ ] Probabilité embauche (0-100%)
- [ ] Performance attendue (1-5 étoiles)
- [ ] Rétention estimée (mois)
- [ ] Facteurs clés (feature importance)
- [ ] Niveau de confiance
- [ ] Recommandation action

**API Endpoints:**
```typescript
POST   /api/ml/predict/hiring-success
POST   /api/ml/train/hiring-model
GET    /api/ml/models
GET    /api/ml/model/:id/metrics
POST   /api/ml/model/:id/deploy
```

#### 13.2 Personalized Recommendations Engine
**Fichiers à créer:**
```
ai-services/recommendations/
├── collaborative-filtering.service.ts
├── content-based.service.ts
└── hybrid-recommender.service.ts
```

**Fonctionnalités:**

**Recommandations candidats (pour recruteurs):**
- [ ] Collaborative filtering:
  - [ ] Recruteurs similaires
  - [ ] Candidats likés par similaires
- [ ] Content-based filtering:
  - [ ] Candidats similaires aux contactés
  - [ ] Matching profil-recherches passées
- [ ] Hybrid approach:
  - [ ] Combinaison collaborative + content
  - [ ] Diversité résultats
  - [ ] Re-ranking final
- [ ] Explainability (pourquoi recommandé)

**Recommandations jobs (pour candidats):**
- [ ] Matching profil-offres
- [ ] Entreprises similaires aux préférées
- [ ] Salaires compatibles
- [ ] Localisations pertinentes

**API Endpoints:**
```typescript
GET    /api/recommendations/candidates/:recruiterId
GET    /api/recommendations/jobs/:candidateId
GET    /api/recommendations/companies/:candidateId
POST   /api/recommendations/feedback
```

#### 13.3 Automated Message Generation
**Fichiers à créer:**
```
ai-services/messaging/
├── message-generator.service.ts
├── template-engine.service.ts
└── personalization.service.ts
```

**Fonctionnalités:**

**Génération messages personnalisés:**
- [ ] First contact message
- [ ] Follow-up message
- [ ] Interview invitation
- [ ] Rejection polie
- [ ] Personnalisation selon:
  - [ ] Profil candidat (skills, projets)
  - [ ] Entreprise recruteur
  - [ ] Poste proposé
  - [ ] Tone of voice
- [ ] Templates pré-configurés
- [ ] A/B testing messages
- [ ] Tracking taux de réponse

**API Endpoints:**
```typescript
POST   /api/messaging/generate
GET    /api/messaging/templates
POST   /api/messaging/templates
POST   /api/messaging/send
GET    /api/messaging/analytics
```

---

### MODULE 14: Mobile & PWA

#### 14.1 Progressive Web App
**Fichiers à créer:**
```
frontend/public/
├── manifest.json
├── sw.js
└── icons/
    ├── icon-192x192.png
    ├── icon-512x512.png
    └── apple-touch-icon.png
```

**Fonctionnalités:**

**PWA Features:**
- [ ] Manifest.json configuration
- [ ] Service Worker installation
- [ ] Offline mode basique
- [ ] Add to Home Screen
- [ ] Push notifications (opt-in)
- [ ] Background sync
- [ ] Cache stratégies:
  - [ ] Cache-first pour assets
  - [ ] Network-first pour API
  - [ ] Stale-while-revalidate pour profils

**Notifications Push:**
- [ ] Opt-in notifications
- [ ] Nouveaux candidats matchés
- [ ] Messages recruteurs (candidats)
- [ ] Alertes limites crédits (recruteurs)
- [ ] Rappels profil incomplet

#### 14.2 Mobile Optimizations
**Fichiers à créer:**
```
frontend/components/mobile/
├── MobileNav.tsx
├── MobileSearch.tsx
├── MobileProfile.tsx
└── BottomTabBar.tsx
```

**Fonctionnalités:**

**Optimisations mobile:**
- [ ] Responsive design (Tailwind breakpoints)
- [ ] Touch-friendly UI (44px min touch targets)
- [ ] Bottom navigation bar
- [ ] Swipe gestures
- [ ] Pull-to-refresh
- [ ] Mobile-optimized forms
- [ ] Camera access (upload CV photo)
- [ ] Geolocation (location autocomplete)

---

### MODULE 15: Advanced Features

#### 15.1 White Label (Enterprise)
**Fichiers à créer:**
```
backend/services/white-label/
├── customization.service.ts
├── theme.service.ts
└── domain.service.ts
```

**Fonctionnalités:**

**Personnalisation:**
- [ ] Custom domain (recruteurs.company.com)
- [ ] Custom logo
- [ ] Custom couleurs (theme)
- [ ] Custom emails (branding)
- [ ] Custom footer
- [ ] Remove "Powered by" branding

**API Endpoints:**
```typescript
POST   /api/white-label/domain
POST   /api/white-label/logo
PATCH  /api/white-label/theme
GET    /api/white-label/config
```

#### 15.2 Technical Assessments
**Fichiers à créer:**
```
backend/services/assessments/
├── test.service.ts
├── question.service.ts
└── evaluation.service.ts
```

**Fonctionnalités:**

**Tests techniques:**
- [ ] Bibliothèque questions par techno
- [ ] Quiz à choix multiples
- [ ] Exercices de code (sandbox)
- [ ] Évaluation automatique
- [ ] Scoring candidat
- [ ] Certificat de compétence
- [ ] Intégration profil candidat

**API Endpoints:**
```typescript
GET    /api/assessments/tests
POST   /api/assessments/tests
GET    /api/assessments/tests/:id
POST   /api/assessments/tests/:id/start
POST   /api/assessments/tests/:id/submit
GET    /api/assessments/results/:candidateId
```

#### 15.3 Video Profiles
**Fichiers à créer:**
```
backend/services/video/
├── upload.service.ts
├── transcription.service.ts
└── analysis.service.ts
```

**Fonctionnalités:**

**Profils vidéo:**
- [ ] Upload vidéo présentation (max 2min)
- [ ] Transcription automatique (Whisper)
- [ ] Génération sous-titres
- [ ] Analyse sentiment
- [ ] Soft skills detection
- [ ] Player intégré profil
- [ ] Compression vidéo

**API Endpoints:**
```typescript
POST   /api/candidates/video/upload
GET    /api/candidates/video/:id
POST   /api/candidates/video/:id/transcribe
DELETE /api/candidates/video/:id
```

---

## 📁 Arborescence Projet Complète {#arborescence-projet}

```
cvtheque-tech/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── deploy-staging.yml
│       └── deploy-production.yml
│
├── frontend/                               # Next.js 14 App
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── layout.tsx
│   │   ├── (candidate)/
│   │   │   ├── dashboard/
│   │   │   ├── profile/
│   │   │   ├── cv/
│   │   │   ├── settings/
│   │   │   └── layout.tsx
│   │   ├── (recruiter)/
│   │   │   ├── dashboard/
│   │   │   ├── search/
│   │   │   ├── candidates/
│   │   │   ├── company/
│   │   │   ├── billing/
│   │   │   └── layout.tsx
│   │   ├── (admin)/
│   │   │   ├── dashboard/
│   │   │   ├── users/
│   │   │   ├── analytics/
│   │   │   └── layout.tsx
│   │   ├── api/                            # API Routes
│   │   │   ├── auth/
│   │   │   ├── candidates/
│   │   │   ├── recruiters/
│   │   │   ├── search/
│   │   │   ├── billing/
│   │   │   ├── webhooks/
│   │   │   └── [...]
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/                             # Shadcn components
│   │   ├── auth/
│   │   ├── candidate/
│   │   ├── recruiter/
│   │   ├── shared/
│   │   └── layout/
│   ├── lib/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── utils.ts
│   │   └── validators.ts
│   ├── hooks/
│   ├── types/
│   ├── styles/
│   ├── public/
│   ├── .env.local
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── backend/                                # Backend Services
│   ├── src/
│   │   ├── services/
│   │   │   ├── auth/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── token.service.ts
│   │   │   │   └── password.service.ts
│   │   │   ├── user/
│   │   │   ├── candidate/
│   │   │   ├── recruiter/
│   │   │   ├── search/
│   │   │   ├── billing/
│   │   │   ├── gdpr/
│   │   │   ├── analytics/
│   │   │   └── integrations/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── utils/
│   │   ├── config/
│   │   └── app.ts
│   ├── .env
│   └── package.json
│
├── ai-services/                            # AI Services
│   ├── ollama-service/
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── prompts.ts
│   │   │   └── config.ts
│   │   └── package.json
│   ├── embedding-service/
│   │   ├── app.py
│   │   ├── models.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   ├── cv-parser/
│   │   ├── src/
│   │   │   ├── parser.service.ts
│   │   │   ├── extractor.service.ts
│   │   │   └── validator.service.ts
│   │   └── package.json
│   ├── matching-engine/
│   │   ├── src/
│   │   │   ├── matcher.service.ts
│   │   │   ├── scorer.service.ts
│   │   │   └── semantic-search.service.ts
│   │   └── package.json
│   └── chatbot/
│       ├── src/
│       │   ├── candidate-bot.service.ts
│       │   ├── recruiter-bot.service.ts
│       │   └── context-manager.service.ts
│       └── package.json
│
├── database/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── init-scripts/
│   │   ├── 01-extensions.sql
│   │   ├── 02-tables.sql
│   │   └── 03-indexes.sql
│   └── backups/
│
├── infrastructure/
│   ├── docker/
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.prod.yml
│   │   ├── Dockerfile.frontend
│   │   ├── Dockerfile.backend
│   │   └── Dockerfile.embedding
│   ├── monitoring/
│   │   ├── prometheus.yml
│   │   ├── grafana/
│   │   │   └── dashboards/
│   │   └── alerting/
│   ├── scripts/
│   │   ├── deploy.sh
│   │   ├── backup.sh
│   │   ├── restore.sh
│   │   └── setup-vps.sh
│   └── Caddyfile
│
├── shared/
│   ├── types/
│   │   ├── user.types.ts
│   │   ├── candidate.types.ts
│   │   ├── recruiter.types.ts
│   │   └── api.types.ts
│   ├── constants/
│   │   ├── plans.ts
│   │   ├── skills.ts
│   │   └── config.ts
│   └── utils/
│       ├── validation.ts
│       └── formatting.ts
│
├── docs/
│   ├── api/
│   │   └── openapi.yaml
│   ├── architecture/
│   ├── setup/
│   └── README.md
│
├── .gitignore
├── .env.example
├── README.md
├── CONTRIBUTING.md
└── LICENSE
```

---

## ✅ Checklist Complète par Fonctionnalité {#checklist-fonctionnalites}

### 🔐 Authentication (20 tâches)
- [ ] Setup Auth.js (NextAuth v5) (src/auth.ts, handlers, Credentials + LinkedIn + GitHub)
- [ ] Email/password registration (POST /api/auth/register/candidate, /recruiter)
- [ ] Email verification flow (EmailVerificationToken, POST/GET /api/auth/verify-email, page /verify-email, token créé à l’inscription)
- [ ] Login avec credentials (Credentials provider, email + password)
- [ ] Forgot password flow (page /forgot-password, POST /api/auth/forgot-password)
- [ ] Reset password flow (page /reset-password, POST /api/auth/reset-password)
- [ ] JWT token generation (session strategy: "jwt", maxAge 30 jours)
- [ ] Refresh token mechanism (JWT renouvelé à chaque requête/session; pas de refresh token séparé)
- [ ] OAuth LinkedIn integration (LinkedIn provider si LINKEDIN_CLIENT_ID/SECRET)
- [ ] OAuth GitHub integration (GitHub provider si GITHUB_CLIENT_ID/SECRET, findOrCreate User dans jwt callback)
- [ ] Profile import from LinkedIn (sync stub 501; OAuth + import profil à brancher)
- [ ] Profile import from GitHub (POST /api/candidates/sync/github par username, UI « Importer depuis GitHub »)
- [ ] 2FA TOTP setup (speakeasy, POST /api/auth/2fa/setup, QR + secret, User.totpSecret)
- [ ] 2FA verification (login: credentials.totp + speakeasy.verify; GET /api/auth/requires-2fa; 2fa/verify, 2fa/disable)
- [ ] Session management (page Paramètres: bloc « Sessions et sécurité » avec dernière connexion + déconnexion; GET /api/users/me/last-login)
- [ ] Logout functionality (signOut dans layout dashboard + Paramètres; NextAuth)
- [ ] Password strength validation (barre + label Très faible→Très fort; minimum 8 car. + maj/chiffre/special; inscription candidat/recruteur + API)
- [ ] Rate limiting login attempts (5 tentatives / 15 min par email, table login_attempts, message lockout sur login)
- [ ] Account lockout after failures (même mécanisme : blocage 15 min après 5 échecs)
- [ ] Security audit logging (login_success/failure/locked + register, reset, delete-account, reactivation; GET /api/admin/audit-logs)

### 👤 User Management (15 tâches)
- [ ] User profile CRUD (GET/PATCH /api/users/me, Account settings: prénom, nom, téléphone)
- [ ] Avatar upload & crop (Account settings, AvatarCropModal, POST /api/users/me/avatar)
- [ ] Preferences management (locale, timezone, emailNotifications; PATCH /api/users/me/preferences)
- [ ] Email notifications settings (preferences.emailNotifications in Account settings)
- [ ] Language selection (i18n) (preferences.locale fr/en in UI; app-wide i18n non implémenté)
- [ ] Timezone management (preferences.timezone in Account settings)
- [ ] Account deletion (soft delete) (POST /api/gdpr/delete-account, deletedAt)
- [ ] GDPR data export (GET /api/users/me/export-data, bouton Export dans Paramètres)
- [ ] GDPR data deletion (suppression compte = soft delete + déconnexion)
- [ ] User roles (candidate/recruiter/admin) (UserRole, session.role, seed admin@example.com)
- [ ] Permissions system (RBAC) (requireRole, requireAdmin dans auth-utils; routes protégées par rôle)
- [ ] User search (admin) (GET /api/admin/users?search=, page /dashboard/admin/users)
- [ ] User moderation (admin) (PATCH /api/admin/users/[id] désactiver/réactiver, UI tableau)
- [ ] Activity logs viewing (GET /api/admin/audit-logs, page /dashboard/admin/activity avec tableau SecurityAuditLog, filtre par action)
- [ ] Account reactivation (request-reactivate, reactivate-account API + pages, lien sur login)

### 💼 Candidate Profile (50 tâches)
- [ ] Profile creation wizard
- [ ] Personal info form
- [ ] Professional summary
- [ ] Current position & salary
- [ ] Work preferences (remote/hybrid)
- [ ] Availability status
- [ ] Experience CRUD operations
- [ ] Experience reorder (displayOrder, POST /api/candidates/experiences/reorder, UI boutons Monter/Descendre)
- [ ] Education CRUD operations
- [ ] Marquer formation en cours (isCurrent dans formulaire + badge « En cours » + bouton Marquer en cours / terminée)
- [ ] Skills CRUD operations
- [ ] Skill level selection
- [ ] Primary skills tagging
- [ ] Skills autocomplete
- [ ] Certifications CRUD
- [ ] Certification file upload (certificateFileUrl, POST /api/candidates/certifications/[id]/upload, PDF/JPEG/PNG/WebP, UI « Joindre / Remplacer »)
- [ ] Projects CRUD operations
- [ ] Project images upload (imageUrls[], POST/DELETE /api/candidates/projects/[id]/images, max 10 images, UI galerie + ajout/suppression)
- [ ] GitHub projects import (GET github-repos?username=; POST projects/import; UI « Importer depuis GitHub » + sélection dépôts)
- [ ] Languages CRUD
- [ ] Languages proficiency
- [ ] Profile completeness calculator
- [ ] Profile score (0-100)
- [ ] Profile preview mode
- [ ] Public profile URL
- [ ] Profile visibility toggle
- [ ] Profile analytics (views)
- [ ] CV upload (PDF, DOCX)
- [ ] CV parsing trigger
- [ ] CV parsing status tracking
- [ ] CV text extraction (PDF/DOCX → text via pdf-parse + mammoth; stored in cvExtractedText)
- [ ] CV AI analysis (heuristic: summary, skills regex + section, score; aiSummary, aiSkillsExtracted, aiProfileScore)
- [ ] Auto-fill profile from CV (GET/POST /api/candidates/cv-suggestions; "Remplir depuis le CV" button when status completed)
- [ ] CV download
- [ ] CV replace
- [ ] CV delete
- [ ] Profile photo upload
- [ ] Profile photo crop (crop step in Account settings before avatar upload; circular crop)
- [ ] LinkedIn profile sync (OAuth provider added when LINKEDIN_CLIENT_ID/SECRET set; "Importer depuis LinkedIn" button + API stub 501)
- [ ] GitHub profile sync (Importer depuis GitHub by username; fills name, bio, blog, company, githubUrl)
- [ ] Profile validation
- [ ] Required fields highlighting
- [ ] Auto-save draft
- [ ] Undo/redo changes
- [ ] Profile versioning (CandidateProfileVersion, snapshot à chaque PATCH profil, GET versions, POST restore, UI « Historique des versions »)
- [ ] Profile changelog (GET /api/candidates/profile/versions/[id]/diff, UI « Voir les changements » avec liste des champs modifiés)
- [ ] Duplicate profile detection
- [ ] Profile export (PDF)
- [ ] Profile sharing (link)
- [ ] Profile embedding code
- [ ] SEO optimization
- [ ] Structured data (JSON-LD)

### 🔍 Recruiter Search (40 tâches)
- [ ] Search interface UI (SearchCandidatesBlock, /dashboard/search)
- [ ] Keyword search (keywords → firstName, lastName, currentTitle, professionalSummary, bio)
- [ ] Skills filter (multi-select) (autocomplete /api/skills/suggest, AND des compétences)
- [ ] Experience filter (range) (experienceMin, experienceMax)
- [ ] Location filter (location contains)
- [ ] Location radius search (non implémenté; nécessite géo)
- [ ] Availability filter (boutons multi, in)
- [ ] Work mode filter (boutons multi, in)
- [ ] Salary range filter (expectedSalaryMin/Max overlap)
- [ ] Must-have skills (AND) (skills[] = tous requis)
- [ ] Nice-to-have skills (OR) (skillsOptional[], UI « Au moins une (OR) »)
- [ ] Excluded skills (NOT) (skillsExcluded[], UI « Exclure (NOT) »)
- [ ] Company filter (past employers) (companyNames[]; expériences avec companyName contains)
- [ ] Education level filter (educationLevels[]; diplôme contains, cases Licence/Master/Doctorat/etc.)
- [ ] Certification filter (certificationNames[]; nom ou organisme certificateur contains)
- [ ] Languages filter (API languageIds; GET /api/languages; cases à cocher Langues)
- [ ] Search query builder (form + URL sync)
- [ ] Boolean operators support (mots-clés: termes = AND, « OR » entre segments, NOT / - pour exclure)
- [ ] Search results display (cartes candidat, compétences, lien profil)
- [ ] Pagination implementation (Précédent/Suivant, page/totalPages)
- [ ] Results per page selector (10, 20, 50)
- [ ] Sort by relevance (option tri; défaut lastUpdated)
- [ ] Sort by experience (yearsOfExperience desc)
- [ ] Sort by last updated (updatedAt desc)
- [ ] Sort by matching score (profileCompleteness)
- [ ] Facets generation (skills) (agrégation sur 500 profils, top 20 compétences)
- [ ] Facets generation (locations) (top 15 lieux)
- [ ] Facets generation (experience) (segments 0-2, 3-5, 6-10, 10+ ans)
- [ ] Faceted navigation (bloc « Affiner par » sous les résultats; clic = applique filtre et relance la recherche)
- [ ] Search filters persistence (URL searchParams, replaceState)
- [ ] Save search functionality (POST /api/recruiters/saved-searches, nom + filters)
- [ ] Load saved search (GET saved-searches/[id], applique aux champs)
- [ ] Edit saved search (PATCH saved-searches/[id] { name, filters }; bouton Renommer + « Mettre à jour cette recherche » avec filtres actuels)
- [ ] Delete saved search (DELETE saved-searches/[id], bouton ×)
- [ ] Search alerts setup (alertEnabled, alertFrequency sur SavedSearch; cron GET /api/cron/search-alerts; UI toggle + quotidien/hebdo)
- [ ] Alert frequency selection (daily/weekly dans PATCH saved-searches + UI)
- [ ] Email alerts sending (lib/email.ts Resend; cron envoie si nouveaux candidats)
- [ ] Search history tracking (localStorage recruiter-recent-searches)
- [ ] Recent searches display (boutons au-dessus des filtres)
- [ ] Search suggestions (compétences via /api/skills/suggest)
- [ ] Advanced search mode (toggle « Recherche avancée »; vue simple mots-clés + lieu, vue avancée = tous les filtres)

### 💳 Subscription & Billing (35 tâches)
- [ ] Plans page display (/dashboard/plans, recruteur/admin)
- [ ] Plan comparison table (tableau comparatif Starter / Pro / Enterprise)
- [ ] Plan features list (cartes + liste par plan)
- [ ] Stripe integration setup (lib/stripe.ts, env, RecruiterProfile stripe fields)
- [ ] Stripe Checkout session (POST /api/billing/create-checkout-session)
- [ ] Payment method form (Customer Portal + GET /api/billing/payment-method, affichage carte)
- [ ] Subscribe to plan (Checkout Pro, webhook sync)
- [ ] Trial period (14 days) (subscriptionEndDate +14j à l’inscription recruteur, statut trial)
- [ ] Upgrade plan flow (souscription Pro via Checkout; Portail pour changement)
- [ ] Downgrade plan flow (Pro→Starter: « Passer au Starter (fin de période) » ou « Passer au Starter immédiatement »; portail Stripe pour changement de plan si configuré)
- [ ] Cancel subscription (POST /api/billing/cancel-subscription cancelNow ou cancel_at_period_end)
- [ ] Cancel at period end (bouton Résilier en fin de période + webhook)
- [ ] Reactivate subscription (bouton Réactiver si cancelAtPeriodEnd)
- [ ] Subscription status display (plans page + dashboard recruteur: plan + statut, lien /dashboard/plans)
- [ ] Next billing date display (subscriptionEndDate sur page Plans + tableau de bord recruteur)
- [ ] Invoice generation (Stripe auto pour abonnements)
- [ ] Invoice PDF creation (Stripe invoice_pdf)
- [ ] Invoice email sending (Stripe + email dunning sur payment_failed)
- [ ] Invoice download (GET /api/billing/invoices, lien PDF + portail)
- [ ] Payment history display (tableau Factures sur /dashboard/plans, BillingInvoicesAndPayment)
- [ ] Payment method management (Customer Portal + affichage last4/brand)
- [ ] Update payment method (Customer Portal)
- [ ] Remove payment method (Customer Portal)
- [ ] Failed payment handling (webhook past_due, bandeau dashboard, blocage reveal-contact)
- [ ] Grace period implementation (accès maintenu pendant past_due, bandeau + blocage révélations)
- [ ] Dunning emails (invoice.payment_failed → sendEmail rappel mise à jour paiement)
- [ ] Account suspension (non-payment) (reveal-contact 403 si past_due ou canceled après subscriptionEndDate)
- [ ] Usage tracking (contacts) (contactsUsedThisMonth, reveal-contact incrémente; GET /api/recruiters/usage)
- [ ] Monthly reset credits (cron GET /api/cron/reset-monthly-contacts, CRON_SECRET)
- [ ] Credits display (dashboard) (recruteur: carte « Contacts ce mois » X / Y ou illimité)
- [ ] Credits alerts (80%, 90%, 100%) (bandeau tableau de bord recruteur selon seuils)
- [ ] Overage handling (403 si limite atteinte; bouton révéler désactivé + message crédits)
- [ ] Webhook handler (Stripe) (POST /api/webhooks/stripe: checkout.session.completed, customer.subscription.updated/deleted, invoice.payment_failed)
- [ ] Webhook signature validation (stripe.webhooks.constructEvent avec STRIPE_WEBHOOK_SECRET)
- [ ] Refund processing (manual) (POST /api/admin/billing/refund, chargeId + optional amount/reason; page /dashboard/admin/refunds)

### 🤖 AI Features (60 tâches)
#### CV Parsing:
- [ ] Setup Ollama connection (lib/ollama.ts, OLLAMA_BASE_URL, generate + retry)
- [ ] Load Llama 3.1 model (OLLAMA_MODEL, user runs `ollama run llama3.1`)
- [ ] PDF text extraction (lib/cv-extract.ts, pdf-parse)
- [ ] DOCX text extraction (lib/cv-extract.ts, mammoth)
- [ ] Prompt engineering for parsing (lib/cv-parse-ai.ts, system + JSON output)
- [ ] Personal info extraction (personalInfo: firstName, lastName, email, phone, location, urls)
- [ ] Skills extraction (skills[] via Ollama or heuristic fallback)
- [ ] Experience extraction (experience[]: company, position, dates, description)
- [ ] Education extraction (education[]: institution, degree, dates)
- [ ] Certifications extraction (certifications[]: name, issuer, date)
- [ ] Projects extraction (projects[]: name, description, technologies, url)
- [ ] Languages extraction (languages[]: name, proficiency)
- [ ] Data normalization (normalizeText, normalizeSkills, dates, slice limits)
- [ ] Confidence scoring (parsed.confidence 0-100, used in score)
- [ ] Error handling & retry (ollama.ts: 3 retries, timeout, fallback to heuristic in upload-cv)

#### Embeddings:
- [ ] Embedding service (Ollama /api/embed, e.g. nomic-embed-text; see lib/embeddings.ts)
- [ ] Load embedding model (OLLAMA_EMBED_MODEL; run `ollama run nomic-embed-text`)
- [ ] Profile text preparation (lib/profile-to-embedding-text.ts: summary, title, skills, experience, education, certs, projects, languages)
- [ ] Generate profile embedding (single text per profile → one vector)
- [ ] Generate skills embedding (skills included in profile text; skillsText available for future use)
- [ ] Store embeddings (candidate_profiles.embedding as JSONB array, embedding_model; no pgvector extension)
- [ ] Batch embedding generation (POST /api/admin/embeddings/batch; limit, onlyMissing, forceModel)
- [ ] Update embeddings on change (profile PATCH and upload-cv trigger generateAndStoreEmbedding)
- [ ] Embedding versioning (embedding_model stored; batch with forceModel to re-embed when model changes)

Similarity search uses in-app cosine over JSONB; optional pgvector can be added later for indexed search.

#### Semantic Search:
- [ ] Query embedding generation (keywords → Ollama embed in POST /api/recruiters/search when useSemantic or sortBy=semantic)
- [ ] Cosine similarity search (lib/semantic-search.ts: findBySemanticSimilarity over JSONB embeddings)
- [ ] Vector + SQL filtering (same Prisma where applied before similarity; facets on semantic result set)
- [ ] Hybrid ranking (sortBy semantic = order by similarity; other sortBy unchanged)
- [ ] Similarity threshold (minSimilarity param, default 0.15; filter candidates below)
- [ ] Results re-ranking (results ordered by similarity; similarityScore 0–1 returned per result)

UI: search with keywords, choose "Similarité (IA)" in sort to use semantic search; results show "X% match" when applicable. Seed: run `npx prisma db seed` (with OLLAMA_BASE_URL set and `ollama run nomic-embed-text` for embeddings on seeded candidates).

#### Matching:
- [ ] Skills matching algorithm (required/optional/excluded; lib/matching.ts)
- [ ] Experience matching (in range, above max, below min with partial scores)
- [ ] Location matching (contains / fuzzy)
- [ ] Salary matching (overlap of expected vs criteria range)
- [ ] Availability matching (candidate in criteria list)
- [ ] Culture fit analysis (availability + workMode alignment)
- [ ] Overall score calculation (weighted 0–100)
- [ ] Score explanation generation (buildExplanation)
- [ ] Strengths identification (identifyStrengths)
- [ ] Concerns identification (identifyConcerns)
- [ ] Recommendations generation (generateRecommendations)
- [ ] Matching cache (in-memory TTL in lib/matching-cache.ts; Redis optional for multi-instance)

API: GET/POST /api/recruiters/candidates/[id]/match with criteria (query or body). Search supports includeMatch to attach matchScore + matchExplanation to each result when filters are applied.

#### Content Generation:
- [ ] Summary generation (lib/content-generation.ts + POST /api/candidates/content/generate type=summary)
- [ ] Description enhancement (enhanceDescription + POST .../generate type=enhanceDescription, POST .../enhance-description by kind+id)
- [ ] Skills analysis (analyzeSkills → technical/soft; type=skillsAnalysis)
- [ ] Skill suggestions (suggestSkills + targetRole; type=skillSuggestions)
- [ ] Gap analysis (gapAnalysis current vs target role/skills; type=gapAnalysis)
- [ ] Certification recommendations (certificationRecommendations; type=certificationRecommendations)
- [ ] Soft skills recommendations (softSkillsRecommendations; type=softSkillsRecommendations)
- [ ] Message generation (generateMessage outreach/followUp; POST /api/recruiters/candidates/[id]/message)
- [ ] Message personalization (personalizeMessage; same route with body.template + role/companyName)

All use Ollama (OLLAMA_BASE_URL). French output. Candidates: POST /api/candidates/content/generate with type + context. Recruiters: POST /api/recruiters/candidates/[id]/message with intent (outreach|followUp) or template for personalization.

#### Chatbot:
- [ ] Candidate assistant (POST /api/candidates/chat; system prompt + history; aide profil/CV/compétences)
- [ ] Recruiter assistant (POST /api/recruiters/chat; system prompt + history; aide recherche candidats)
- [ ] Context management (lib/chatbot: getSystemPrompt(role), buildHistoryContext(messages))
- [ ] Conversation history (Conversation + ChatMessage in DB; GET .../chat?conversationId= pour messages)
- [ ] Tool calling (search) (recruiter: parseSearchIntent → executeRecruiterSearch; résultat injecté dans le prompt)
- [ ] Natural language parsing (parseSearchIntent via Ollama JSON: keywords, skills, location, experienceMin/Max)

Ollama requis. Body: { message, conversationId? }. Réponse: { reply, conversationId, messageId }. GET /api/candidates/chat et GET /api/recruiters/chat pour lister les conversations ou récupérer les messages.

### 📊 Analytics (25 tâches)
- [ ] Candidate views tracking (ProfileView: vues anonymes via GET profil public, vues recruteur via POST /api/recruiters/candidates/[id]/view au chargement de la fiche candidat)
- [ ] Profile views counter
- [ ] Companies interested list
- [ ] Views over time chart
- [ ] Profile score display
- [ ] Improvement suggestions
- [ ] Benchmark comparisons (GET /api/candidates/analytics: benchmark = moy. plateforme vues/score; UI « Comparaison & objectifs »)
- [ ] Recruiter searches tracking
- [ ] Top skills searched
- [ ] Conversion funnel (search→view→contact)
- [ ] Time to contact metric (GET /api/admin/analytics/time-to-contact?days=; avg vue→favori)
- [ ] Credits usage tracking (GET /api/recruiters/analytics: creditsUsage.used/limit)
- [ ] ROI calculation
- [ ] Platform-wide metrics (GET /api/admin/analytics/overview?days=: totals + inPeriod)
- [ ] Market trends analysis
- [ ] Skill demand tracking (GET /api/admin/analytics/top-skills?trend=1: previousCount, trend up/down/new)
- [ ] Salary insights (GET /api/admin/analytics/salary-insights: anonymized percentiles + distribution)
- [ ] Tech reports generation (GET /api/admin/analytics/report?format=json|html: overview, funnel, top skills, salary)
- [ ] Export analytics (CSV)
- [ ] Dashboard graphs (Recharts)
- [ ] Real-time updates (SSE: GET /api/notifications/stream; event « profile_view » quand un recruteur consulte le profil; pushToUser)
- [ ] Custom date ranges
- [ ] Comparison periods
- [ ] Goals & KPIs tracking (preferences.goals.profile_views_month/week; GET analytics retourne goalProgress; objectif dans UI)
- [ ] Alerts on anomalies (model Alert; GET/PATCH /api/admin/alerts; cron GET /api/cron/check-anomalies si login_failure > 10/h)

Recruiter search tracking: RecruiterSearchLog (filters + resultCount) créé à chaque POST /api/recruiters/search. Top skills: GET /api/admin/analytics/top-skills (skills extraites des filters; ?trend=1 pour demande/évolution). Funnel: GET /api/admin/analytics/funnel (recherches → vues → favoris). Candidat: GET /api/candidates/analytics (benchmark plateforme, goalProgress si preferences.goals; période personnalisable, suggestions), GET /api/candidates/analytics/export?format=csv. Recruteur: GET /api/recruiters/analytics (creditsUsage.used/limit, recherches, vues, favoris, top skills). Admin: GET /api/admin/analytics/overview (métriques plateforme), GET /api/admin/analytics/time-to-contact (délai vue→favori), GET /api/admin/analytics/salary-insights (distribution salaires anonymisée), GET /api/admin/analytics/report?format=json|html (rapport agrégé). Objectifs: preferences.goals.profile_views_month|week (PATCH /api/users/me/preferences). Alertes: modèle Alert, GET/PATCH /api/admin/alerts, cron GET /api/cron/check-anomalies (pic login_failure). Temps réel: GET /api/notifications/stream (SSE), event « profile_view » (notification-bus + pushToUser lors d’une vue profil).

### 🔗 Integrations (30 tâches)
#### LinkedIn:
- [ ] OAuth flow (sign-in with LinkedIn + link flow: GET /api/candidates/sync/linkedin/connect → callback)
- [ ] Profile import (firstName, lastName, headline → currentTitle, vanityName → linkedinUrl via v2/me when available)
- [ ] Experience import (mappers in `src/lib/linkedin-api.ts` + sync route; data only with LinkedIn partner API r_fullprofile, which is closed)
- [ ] Skills import (name only; mappers ready; endorsements not stored; data only with partner API)
- [ ] Education import (mappers ready; data only with LinkedIn partner API)
- [ ] Photo import (picture from userinfo)
- [ ] Sync functionality (POST /api/candidates/sync/linkedin; LinkedInAccount.lastSyncedAt)
- [ ] Conflict resolution (body.conflictStrategy: prefer_linkedin | prefer_mine)

#### GitHub:
- [ ] OAuth flow (sign-in with GitHub + link: GET /api/candidates/sync/github/connect → callback; GitHubAccount)
- [ ] Repositories listing (GET /api/candidates/github/repos?username=; token used when linked)
- [ ] Languages analysis (GET /api/candidates/github/stats: languages aggregate from repos/languages API)
- [ ] Activity level calculation (high/moderate/low from last pushed_at; in stats)
- [ ] Projects import (GET /api/candidates/projects/github-repos?username= + import; déjà en place)
- [ ] Stats display (GET /api/candidates/github/stats: reposCount, totalStars, totalForks, languages, activityLevel, lastActivityAt)
- [ ] Score calculation (0-100 from repos, stars, languages count, activity; dans stats)

#### Calendar:
- [ ] Google Calendar OAuth (GET /api/calendar/connect/google → callback, CalendarAccount)
- [ ] Outlook Calendar OAuth (GET /api/calendar/connect/outlook → callback)
- [ ] Availability fetching (GET /api/calendar/availability?from=&to=, freebusy Google/Outlook)
- [ ] Time slot suggestions (GET /api/calendar/slots?from=&to=&duration=30&step=30)
- [ ] Interview scheduling (POST /api/interviews: candidateProfileId, scheduledAt, durationMinutes, title; creates Interview + calendar event if linked)
- [ ] Calendar invitations (attendee email added to event when creating interview; GET /api/calendar/status)
- [ ] Reminders sending (GET /api/cron/send-interview-reminders: rappel 24h et 1h avant, email + SSE event `interview_reminder`; Interview.reminder24hSentAt / reminder1hSentAt)
- [ ] Cancellation handling (PATCH /api/interviews/[id] { status: "cancelled" } + annulation événement calendrier)

#### ATS:
- [ ] Lever integration
- [ ] Greenhouse integration
- [ ] Workable integration
- [ ] Field mapping
- [ ] Bidirectional sync
- [ ] Webhook handling

### 🛡️ Security & GDPR (30 tâches)
- [ ] Consent modal (ConsentModal pour candidats; GET/POST /api/gdpr/consent)
- [ ] Consent versioning (consentVersion sur CandidateProfile; CONSENT_VERSION; re-prompt si version < courante)
- [ ] Consent opt-in/out (POST accept, PATCH withdraw → dataRetentionUntil; opt-out dans Paramètres)
- [ ] Consent history (GET /api/gdpr/consent-history; SecurityAuditLog gdpr_consent / gdpr_consent_withdraw)
- [ ] Data export (JSON) (GET /api/users/me/export-data)
- [ ] Data export (PDF) (GET /api/users/me/export-data?format=pdf → HTML imprimable)
- [ ] Data rectification (PATCH profil, PATCH /api/users/me)
- [ ] Right to be forgotten (POST /api/gdpr/delete-account → User.deletedAt)
- [ ] Data portability (export JSON + PDF)
- [ ] Right to object (PATCH /api/gdpr/consent = retrait consentement)
- [ ] Data retention policies (dataRetentionUntil; 2 ans après retrait)
- [ ] Automated deletion (2 years) (cron GET /api/cron/gdpr-retention)
- [ ] Expiration notifications (optionnel: notifier avant dataRetentionUntil)
- [ ] Soft delete implementation (User.deletedAt; requêtes deletedAt: null)
- [ ] Anonymization process (optionnel: anonymiser PII au lieu de soft-delete)
- [ ] Activity logging (SecurityAuditLog + logSecurityEvent)
- [ ] Audit trail (security_audit_logs; actions login, register, password_reset, gdpr_consent, etc.)
- [ ] Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy dans next.config)
- [ ] Rate limiting (rate-limit.ts; appliqué sur delete-account; LoginAttempt pour login)
- [ ] CORS configuration (Next.js same-origin par défaut; configurable si besoin)
- [ ] SQL injection prevention (Prisma requêtes paramétrées)
- [ ] XSS prevention (React escape; export HTML escapeHtml)
- [ ] CSRF protection (NextAuth cookies same-site; API avec session)
- [ ] Input validation (zod sur routes sensibles)
- [ ] Output encoding (JSON API; HTML escapé pour export PDF)
- [ ] Password hashing (bcrypt dans auth + register)
- [ ] SSL/TLS enforcement (déploiement / reverse proxy)
- [ ] Data encryption at rest (base de données / hébergeur)
- [ ] Data encryption in transit (HTTPS déploiement)
- [ ] Backup & recovery plan (opérationnel)

### 🎨 UI/UX (40 tâches)
- [ ] Design system setup (Shadcn)
- [ ] Color palette
- [ ] Typography system
- [ ] Spacing scale
- [ ] Component library
- [ ] Button variants
- [ ] Input components
- [ ] Form components
- [ ] Card components
- [ ] Modal components
- [ ] Toast notifications (sonner; save/update search, favoris, expérience add/delete)
- [ ] Loading states
- [ ] Empty states
- [ ] Error states
- [ ] Success states
- [ ] Skeleton loaders
- [ ] Progress indicators
- [ ] Badges & pills
- [ ] Avatars
- [ ] Icons (Lucide)
- [ ] Responsive design
- [ ] Mobile navigation
- [ ] Touch gestures
- [ ] Pull-to-refresh
- [ ] Infinite scroll
- [ ] Virtual scrolling
- [ ] Drag & drop
- [ ] Keyboard navigation
- [ ] Accessibility (ARIA)
- [ ] Screen reader support
- [ ] Focus management
- [ ] Dark mode
- [ ] Theme switcher
- [ ] Animations (Framer Motion)
- [ ] Transitions
- [ ] Microinteractions
- [ ] Loading animations
- [ ] Success animations
- [ ] Error animations
- [ ] Confetti effects

### ⚙️ DevOps (35 tâches)
- [ ] Git repository setup
- [ ] Branch strategy (Gitflow)
- [ ] Docker Compose dev
- [ ] Docker Compose prod
- [ ] Dockerfiles optimization
- [ ] Environment variables
- [ ] Secrets management
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Automated tests
- [ ] Linting (ESLint)
- [ ] Code formatting (Prettier)
- [ ] Type checking (TypeScript)
- [ ] Build optimization
- [ ] Bundle size analysis
- [ ] Deployment scripts
- [ ] Zero-downtime deployment
- [ ] Blue-green deployment
- [ ] Rollback strategy
- [ ] Database migrations
- [ ] Seed data
- [ ] Backup automation
- [ ] Restore testing
- [ ] Monitoring setup (Grafana)
- [ ] Metrics collection (Prometheus)
- [ ] Log aggregation (Loki)
- [ ] Uptime monitoring (Uptime Kuma)
- [ ] Error tracking (Sentry alternative)
- [ ] Performance monitoring
- [ ] APM (Application Performance)
- [ ] Alerting rules
- [ ] Incident response plan
- [ ] SSL certificates (Let's Encrypt)
- [ ] CDN setup (Cloudflare)
- [ ] DDoS protection
- [ ] Load balancing

---

## 📝 Notes de Développement

### Ordre de développement recommandé:

1. **Semaine 1-2**: Auth + User Management + Database
2. **Semaine 3-4**: Candidate Profile + CV Upload
3. **Semaine 5-6**: CV Parsing IA + Embeddings
4. **Semaine 7-8**: Recruiter Dashboard + Search
5. **Semaine 9-10**: Billing + Subscriptions
6. **Semaine 11-12**: Analytics + RGPD + Tests + Deploy MVP

### Stack technique recommandé:
- **Frontend**: Next.js 14, TypeScript, Tailwind, Shadcn/ui
- **Backend**: Next.js API Routes ou FastAPI
- **Database**: PostgreSQL + pgvector
- **Cache**: Redis
- **Storage**: MinIO
- **AI**: Ollama (Llama 3.1) + sentence-transformers
- **Monitoring**: Grafana + Prometheus
- **Deployment**: Docker + Caddy

### Ressources utiles:
- Prisma docs: https://www.prisma.io/docs
- Next.js docs: https://nextjs.org/docs
- Ollama docs: https://ollama.com/docs
- Shadcn/ui: https://ui.shadcn.com
- Stripe docs: https://stripe.com/docs

---

**Total estimé: ~300-400 tâches sur 12 mois**

Ce document doit être utilisé comme référence tout au long du développement. Chaque module peut être développé de manière indépendante en suivant l'ordre des phases.

## Référence LinkedIn – Adaptation CVthèque {#reference-linkedin-cvtheque}

Ce document adapte les fonctionnalités LinkedIn (recherche et recrutement) au contexte **CVthèque Tech/IT** : statut actuel (✅ existant, 🔄 prévu, ➖ non prioritaire).

---

## 🎯 1. Recherche & Filtres Avancés

### Filtres principaux

| LinkedIn | CVthèque | Statut |
|----------|---------|--------|
| Mots-clés (titres, compétences, entreprises) | Mots-clés + compétences requises/optionnelles/exclues + entreprises | ✅ Existant |
| Localisation (ville, rayon, plusieurs) | Ville / pays | ✅ Existant ; 🔄 Rayon (km) et multi-localisation prévus |
| "Open to work in [location]" | Disponibilité / préférence travail | ✅ Existant (availability, workMode) |

### Niveau d'expérience

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Internship, Entry, Associate, Mid-Senior, Director, Executive | Années d'expérience (min / max) | ✅ Existant |
| Niveau séniorité explicite | Peut être dérivé des années ou ajouté | 🔄 Prévu (champ séniorité) |

### Filtres professionnels

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Entreprises actuelles/passées | Entreprises (companyNames) | ✅ Existant |
| Écoles, diplômes, domaine d'études | Niveau formation (educationLevels) | ✅ Existant |
| Années d'expérience | experienceMin / experienceMax | ✅ Existant |
| Secteur, taille entreprise, fonction | — | ➖ Optionnel (secteur Tech/IT par défaut) |
| Certifications | certificationNames | ✅ Existant |

### Filtres avancés type Recruiter

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Job titles (current, past) | Mots-clés + poste actuel (currentTitle) | ✅ Existant |
| Seniority level | — | 🔄 Prévu |
| Years at current company / in position | — | 🔄 Prévu (données expériences) |
| Profile language | Langues (languageIds) | ✅ Existant |
| Certifications, Publications, Patents, Honors | Certifications + projets | ✅ Partiel ; publications/brevets ➖ optionnel |

---

## 💼 2. Signaux d'intérêt

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Open to Work (badge, types d'opportunités, localisations, remote/hybrid) | availability, workMode | ✅ Existant |
| Dernière activité, mise à jour profil | lastUpdated, profil mis à jour | ✅ Existant (tri lastUpdated) |
| Changement de poste récent | — | 🔄 Prévu (dernière expérience) |

---

## 📊 3. Fonctionnalités type Recruiter

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Recherche booléenne (OR/AND/NOT) | skills + skillsOptional + skillsExcluded | ✅ Existant (équivalent sémantique) |
| Pipelines, projets, tags, notes | Favoris + recherches sauvegardées | ✅ Favoris et saved searches ; 🔄 Tags/notes prévus |
| InMail / messages directs | — | ➖ Hors scope MVP (email candidat disponible) |

---

## 🤖 4. IA & Suggestions

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Recommended matches (description poste, profils similaires) | matchScore, semantic sort, explication | ✅ Existant (tri sémantique + score) |
| Talent Insights (marché, salaires, dispo talents) | — | 🔄 Prévu (analytics / rapports) |
| Compétences similaires, titres alternatifs | Suggestions compétences (suggest API) | ✅ Existant pour compétences |

---

## 📧 5. Outreach & Communication

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| InMail, templates, analytics | — | ➖ Non prioritaire |
| Connection requests, email finder | Export / contact candidat | 🔄 Prévu (fiche candidat + contact) |

---

## 📈 6. Analytics & Reporting

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Pipeline (candidats par étape, conversion, time to fill) | — | 🔄 Prévu (dashboard recruteur) |
| Performance recherche (requêtes, filtres, CTR) | — | 🔄 Prévu |
| Talent pool (skills, géo, expérience) | Facettes (skills, locations, experience) | ✅ Existant (facets) |

---

## 🔔 7. Alertes & Notifications

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Nouveaux profils matchant critères | Recherches sauvegardées + alerte (alertEnabled, alertFrequency) | ✅ Modèle présent ; 🔄 Jobs/notifications à brancher |
| Candidats "Open to Work", mise à jour profils | — | 🔄 Prévu |

---

## 🎓 8. Éducation & Certifications

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Écoles, type de diplôme, domaine, année | educationLevels, formations (API profil) | ✅ Existant |
| Certifications, organisme, date | certificationNames, certifications (profil) | ✅ Existant |

---

## 🌍 9. Filtres géographiques

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Plusieurs localisations (OR), rayon (km), exclure | location (texte) | ✅ Existant ; 🔄 Rayon + multi-localisation prévus |
| Remote, willing to relocate | workMode, availability | ✅ Existant |

---

## 💡 10. Compétences & niveaux

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Skills requis / optionnels, niveau (beginner–expert) | skills, skillsOptional, skillsExcluded ; niveau en profil | ✅ Existant (profil : proficiencyLevel) |
| Endorsements, nombre, qui a endorsé | — | ➖ Non prioritaire |

---

## 🏆 11. Accomplissements

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Projets, langues, bénévolat | Projets, langues (profil) | ✅ Existant |
| Publications, brevets, récompenses | — | ➖ Optionnel (champs libres possibles plus tard) |

---

## 📱 12. Par type d’abonnement

Adaptation CVthèque (plans) :

- **Gratuit / Candidat** : profil, visibilité, dépôt CV. ✅ Existant.
- **Recruteur (base)** : recherche, filtres, favoris, recherches sauvegardées. ✅ Existant.
- **Recruteur (avancé)** : alertes, analytics, export, limites levées. 🔄 Prévu (voir roadmap phases 2–4).

---

## 🔧 13. Intégrations & outils

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| ATS, export, sync | Export candidats, API | 🔄 Prévu (Phase 3) |
| Extensions navigateur | — | ➖ Optionnel |

---

## 🎯 14. Bonnes pratiques recherche

- **Booléen** : en CVthèque utiliser **Compétences requises** (ET), **Compétences optionnelles** (OU), **Compétences exclues** (NON). ✅ Existant.
- **Mots-clés** : titre de poste, entreprise, résumé. ✅ Existant (keywords + champs profil).
- **Tri** : pertinence, expérience, dernière mise à jour, score de match, sémantique. ✅ Existant.

---

## 📊 15. Données extraites des profils (CVthèque)

Déjà disponibles pour la recherche / affichage :

- **Contact** : email (si autorisé), pas de téléphone public par défaut.
- **Expérience** : poste, entreprise, dates, description, poste actuel.
- **Formation** : établissement, diplôme, dates.
- **Compétences** : liste + niveau (proficiency).
- **Langues** : niveau.
- **Certifications** : nom, organisme, URL, document.
- **Projets** : nom, description, technologies, URLs.
- **Résumé** : professionalSummary.
- **Localisation** : location.
- **Score** : matchScore, matchExplanation, profileCompleteness.

---

## 🚀 16. Évolutions récentes (IA & mobile)

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Matching IA, suggestions intelligentes | Tri sémantique, matchScore, explication | ✅ Existant |
| Talent insights, analytics prédictifs | — | 🔄 Prévu (phases 2–4) |
| Mobile, notifications, actions rapides | App responsive ; notifications | ✅ Responsive ; 🔄 Notifications prévues |

---

**Légende :**  
✅ **Existant** = déjà implémenté (recherche, profil, favoris, saved searches, facets, etc.).  
🔄 **Prévu** = prévu dans la roadmap (phases 1–4).  
➖ **Non prioritaire / hors scope** = non prévu ou optionnel.

Ce document sert de grille de référence pour aligner les évolutions produit sur les usages LinkedIn tout en restant focalisé sur la CVthèque Tech/IT (B2B, parsing, scoring IA).

Generate the complete project structure.
Create folders and files with full code.
Output file tree first, then each file content.