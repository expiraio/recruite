# Analyse — Prochaines étapes dev & améliorations

Basé sur `docs/features/` et `IMPLEMENTATION_STATUS.md`.  
**Objectif :** prioriser ce qu’il reste à développer et à améliorer.

---

## 1. État actuel (résumé)

| Module | Implémenté | Reste à faire (specs) |
|--------|------------|------------------------|
| **01 ATS & Pipeline** | Kanban, étapes config, bulk, stale alert, automations (email, Slack, SMS, WhatsApp), stage_stale | — |
| **02 Sourcing** | Viviers, outreach sequences, cooptation (lien + visibilité) | Nurturing, warmth score, open/click tracking |
| **03 Job offers** | UTM, brouillon, multiposting minimal, templates, Smart Apply minimal, **attribution/ROI par source (dashboard)**, **score inclusivité (annonce)** | SEO titre, prévisualisation LinkedIn/Indeed, multiposting 50+ boards |
| **04 Screening** | Knockout, scorecards, anonymat jusqu’à étape, tests/assessments, comparaison candidats | DEI au-delà du genre volontaire (spec 04) |
| **05 Interviews** | Entretiens liés, rappels 24h/1h, lien planif (Calendly/Cal.com), **agenda interne (créneaux in-app, sans Calendly)** : recruteur ajoute des créneaux, candidat choisit et réserve → création `Interview`, guides, kit feedback, rappel 48h | Sync Calendly (optionnel), entretiens vidéo asynchrones |
| **06 Employer brand** | Templates email, portail candidat, site carrières, Glassdoor link + widget, NPS, demande d’avis après embauche, **feedback structuré 48h (recruteur → candidat)** | Builder no-code site carrières |
| **07 Collaboration** | Notes (équipe/manager/privé), @mention, share link candidat, AgencyHub minimal, workflow approbation postes | Portail agence (soumission candidat), brief mission, honoraires, notation agences |
| **08 Analytics** | Dashboard, coûts, export COMEX, DEI, objectifs, prévisions, NL analytics (intent + charts) | — |
| **09 Offers & contracts** | Lettre d’offre, expiry, templates, handoff, start date, rappels J-7/3/1, checklist, notif embauche, e-sign, approbation multi-niveaux | — |
| **10 Strategic** | (hors scope actuel) | Agentic AI, Skills Engine, Support Human-AI, Pricing, Mobile, Contrat 3 min, etc. |

---

## 2. Ce qu’il reste à développer (priorisé)

### Priorité haute — impact direct recrutement

| # | Feature | Module | Effort | Notes |
|---|---------|--------|--------|------|
| 1 | **Agenda interne (créneaux in-app)** | 05 | — | **Fait.** `InterviewSlot`, GET/POST/DELETE slots par offre, candidat : available-slots + book-slot, UI dans EditJobOfferForm et MyApplicationsList. Pas de Calendly. |
| 2 | **Sync Calendly (optionnel)** | 05 | — | **Fait.** GET `.../slots/import-calendly` + `src/lib/calendly.ts` ; bouton « Importer depuis Calendly » dans EditJobOfferForm. CALENDLY_ACCESS_TOKEN requis. |
| 3 | **Attribution & ROI par source** | 03 | — | **Fait.** conversionBySource + attributionBySource dans recruitment-stats ; coûts JobPosting par jobBoard.slug ; dashboard tableau Attribution & ROI par source. |
| 4 | **Entretiens vidéo asynchrones** | 05 | — | **Fait.** Questions par offre (EditJobOfferForm), candidat enregistre ou upload fichier (Mes candidatures → Questions vidéo), recruteur visionne dans le drawer. AsyncVideoQuestion, AsyncVideoResponse, APIs CRUD questions + upload + GET responses. |

### Priorité moyenne — confort & collaboration

| # | Feature | Module | Effort | Notes |
|---|---------|--------|--------|------|
| 4 | **Portail agence (soumission candidat)** | 07 | Élevé | Agences loguent → voient offres “ouvertes aux agences”, soumettent candidat (création/lien profil + application). Spec: 07 §3 AgencyHub. |
| 4 | **Portail agence (soumission candidat)** | 07 | — | **Fait.** UserRole.agency, AgencyUser, JobOffer.openToAgencies ; GET/POST agency/offers, submit-candidate ; EditJobOfferForm « Ouverte aux agences » ; /dashboard/agency + /dashboard/agency/offers/[id]. Comptes agence créés par admin. |
| 5 | **Brief de mission + Honoraires + Notation** | 07 | — | **Fait.** Brief : JobOffer.agencyBrief/agencyBriefDeadline, formulaire recruteur, affichage portail agence. Honoraires : AgencyContract (défaut ou par offre), AgencyFee créé à l’embauche ; API contrats, bloc « Contrats & honoraires » par agence sur page Entreprise. Notation : AgencyRating 1-5 après embauche/rejet, formulaire dans drawer candidat. |
| 6 | **Feedback structuré garanti 48h** | 06 | — | **Fait.** Interview.recruiterFeedbackToCandidate, candidateFeedbackSentAt, candidateFeedbackReminderSentAt ; PATCH interview, POST send-feedback-to-candidate ; cron candidate-feedback-reminder ; bloc « Feedback au candidat » dans le drawer. |

### Priorité basse / roadmap long terme

- **04 DEI** : étendre au-delà du genre volontaire (spec 04) — déjà beaucoup en 08.
- **07** : Brief mission agence, honoraires, notation agences.
- **10 Strategic** : Agentic AI, Skills Engine, Pricing modulaire, Contrat 3 min, Mobile natif, etc. — à traiter comme roadmap séparée.

---

## 3. Améliorations (sans nouvelle spec)

### Qualité & robustesse

- **Tests** : couvrir les APIs critiques (applications, recruitment-stats, offer-letter, automations). **Partiel** : bulk validation (validation.test.ts), offer-letter-templates (replaceOfferLetterPlaceholders + templates), **invoice-utils** (getNextInvoiceNumber, createPlatformInvoice avec mock Prisma), **nl-query-intent** (intent detection pour recruitment-stats/nl-query : getNlQueryIntent, 12 tests).
- **Erreurs / limites** : messages clairs sur champs obligatoires, limites (ex. 500 candidatures), et rollback propre sur PATCH bulk. **Bulk** : limite 500 ids, message 400 en français, message 500 en français (« Réessayez ou sélectionnez moins de candidatures »), mise à jour en base dans une transaction (rollback en cas d’erreur). **Messages d'erreur** : **Fait** — 400/404/500 en français sur l’ensemble des routes concernées. **Validation 400** : **Fait** — « Validation failed » remplacé par « Données invalides. Vérifiez les champs. » sur les routes recruiter, candidate, auth, admin, deals, scout. Tests de validation bulk : validation.test.ts.
- **Sécurité** : vérifier que tous les endpoints recruiter/candidate respectent bien `companyId` / `recruiterId` et pas d’accès cross-tenant.

### UX & performance

- **Liste globale** : pagination ou virtualisation si > 100 lignes ; indicateur “X candidatures” avant export. **Message page courante** : si total > 50, affichage « Affichage de la page courante (50 par page). L'export CSV contient les candidatures de cette page (filtres appliqués). » **Fait.**
- **Dashboard analytics** : chargement progressif (skeleton) et **cache court 1 min** (évite re-fetch à chaque onglet) — **fait**. Indication « Cache 1 min » + bouton Actualiser.
- **Drawer candidat** : ancres (nav « Aller à la section ») et **sections repliables** — Entretiens, Notes, Tests, Grille d'évaluation, Lettre d'offre en `<details>`/`<summary>` avec chevron ; Entretiens ouvert par défaut. **Fait** (OfferApplicationsBlock).
- **Formulaires longs** (ex. édition offre) : sauvegarde brouillon automatique ou “Ne pas perdre les modifications” en quittant. **Fait** : beforeunload + bandeau « Modifications non enregistrées » avec bouton « Abandonner les modifications » et « Annuler » (rester sur la page) ; confirmation avant abandon.

- **Notifications** : **Fait** — Inbox (skeleton, indicateur de rafraîchissement, aria-live, empty state, bouton Marquer comme lu au survol) ; dropdown header (Tout marquer lu, marquer lu au clic, focus, CTA empty state).
- **Plans & tarification (recruteurs)** : **Fait** — Page `/dashboard/plans` : usage révélations (X/Y contacts ce mois + barre), abonnement actuel (Starter/Pro/Enterprise), liens utiles (Tarifs, Factures, Support), cartes plans avec icônes et plan Pro mis en avant, actions (portail Stripe, réactiver, choisir Pro).

- **Mes reçus & factures** — Page `/dashboard/invoices` pour scouts/candidats : filtres (type, année), résumé (total perçu, nombre de reçus), statut Payé/Envoyé, export CSV, message vide avec lien Talent Broker. API `/api/me/invoices` avec `summary` et erreurs en français. Seed : exemples pour démo. **Fait.**

- **Export COMEX** : déjà avec Cooptation ; vérifier scope `company` cohérent avec le reste (fait si export utilise le même `recruiterWhere`).
- **DEI** : export BDES déjà en place ; optionnel : rapport “Conformité IA” (spec 10.7) pour audits.

### Documentation

- **IMPLEMENTATION_STATUS.md** : garder à jour à chaque livraison (dernière ligne “Last updated”).
- **README ou CONTRIBUTING** : indiquer où sont les specs (`docs/features/`), le statut (`IMPLEMENTATION_STATUS.md`), et l’ordre suggéré (ce fichier).

---

## 4. Ordre suggéré pour la suite

**Prochaine étape recommandée :**  
→ **Système affiliés** : **Fait.** Modèle Affiliate, API admin CRUD, page admin liste/création/édition/suppression, copie lien inscription, attribution à l’inscription (?affiliate=).  
→ **Mise à jour doc** : après chaque livraison, mettre à jour la ligne « Dernière mise à jour » en bas de ce fichier et de `IMPLEMENTATION_STATUS.md`.

1. **Court terme (1–2 sprints)**  
   - ~~**Feedback 48h candidat**~~ (fait).  
   - ~~**Attribution / ROI par source**~~ (fait).  
   - ~~**Tests ciblés invoice-utils**~~ (fait).  
   - ~~**Messages d'erreur clairs**~~ (fait).  
   - **Optionnel** : garder IMPLEMENTATION_STATUS et ce fichier à jour.

2. **Moyen terme (1–2 mois)**  
   - ~~**Sync Calendly (ou Cal.com)**~~ (fait : import créneaux + création créneaux agenda interne).
   - ~~**Job builder**~~ (fait : score inclusivité + SEO + prévisualisation).
   - ~~**Mes reçus & factures**~~ (fait : filtres, résumé, export CSV, seed exemples).
   - **Portail agence** : accès dédié + soumission candidat (MVP sans honoraires/notation).

3. **Long terme**  
   - ~~**Vidéo asynchrone**~~ (fait : questions par offre, enregistrement/upload candidat, lecture recruteur).  
   - **Roadmap 10** (Agentic AI, Skills, Pricing, etc.) selon la stratégie produit.

---

## 5. Référence rapide des specs

| Fichier | Contenu clé |
|---------|-------------|
| `01-ats-pipeline.md` | Kanban, automations, stale — **fait** |
| `02-sourcing.md` | Viviers, outreach, cooptation — **fait** (hors nurturing) |
| `03-job-offers-distribution.md` | Multiposting, job builder, Smart Apply, attribution — **partiel** |
| `04-screening-evaluation.md` | Knockout, scorecards, anonymat, tests — **fait** |
| `05-interviews.md` | Planification, rappels, guides, kit feedback, ~~sync Calendly~~, ~~vidéo async~~ — **fait** |
| `06-employer-brand.md` | Site carrières, templates, NPS, Glassdoor — **fait** (hors builder no-code) |
| `07-collaboration.md` | Notes, @mention, share link, approbation postes, **AgencyHub portail** — **portail agence à faire** |
| `08-analytics.md` | Dashboard, DEI, COMEX, NL — **fait** |
| `09-offers-contracts.md` | Lettre d’offre, e-sign, approbation — **fait** |
| `10-strategic-roadmap.md` | AI, Skills, Pricing, Mobile, Contrat 3 min — **roadmap séparée** |

---

*Dernière mise à jour : Plans & tarification (usage, liens utiles, UI cartes/actions). Prochaines options : Roadmap 10 (stratégique) ou améliorations ciblées (tests, UX, DEI).*
