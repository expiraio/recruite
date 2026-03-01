# 03 — Job offers & distribution

**Source:** recruiting_features_non_ia.html (Module 03)  
**Roadmap:** V1 Foundation (multiposting, basics); V2–V4 (Smart Apply, SEO, attribution).

## Current state

- **Recruiters:** Create/edit/publish job offers; one place (cvtheque). No multiposting to external job boards.
- **Candidates:** Browse, filter, AI search, apply with message; save for later. No 1-click apply with LinkedIn/GitHub.
- **Job offer form:** Title, description, location, employment type, seniority, work mode, skills, salary range, benefits, Match Réel fields. No job description builder/SEO checker or A/B testing.
- **Attribution:** No UTM/source tracking on application links; no ROI by source.

---

## 1. Multiposting — 1 offre → 100+ job boards — **Critical**

**Goal:** Publier une offre simultanément sur LinkedIn, Indeed, Glassdoor, WTTJ, L’OEIL, Monster, APEC, Pôle Emploi, Remotive, etc., depuis la plateforme.

**Acceptance criteria**

- [ ] **Intégration 50+ job boards** (gratuits et payants) depuis une interface unique; sélection par offre.
- [ ] **Boards spécialisés** : tech (GitHub Jobs), design (Dribbble), remote (Remotive, We Work Remotely), startups (AngelList).
- [ ] **Localisation des offres** : format adapté aux exigences de chaque board (mapping champs).
- [ ] **Budget sponsoring** : allouer un budget par poste pour les publications payantes; suivi dépense (optional).
- [ ] **Programmation** : publier à une date/heure donnée pour maximiser la visibilité.

**Technical notes**

- Job board APIs (Indeed, LinkedIn Job Wrapping, etc.) or aggregators (e.g. JobAdder, Broadbean). Start with 5–10 key boards + manual “export to board” links.
- New: `JobBoard` model, `JobPosting` (offerId, boardId, status, externalId, postedAt, cost?).
- UI: “Publier sur les job boards” from offer detail; checkboxes per board; sync status in background.

---

## 2. Job description builder & SEO — **High**

**Goal:** Aider à rédiger des offres percutantes, inclusives et optimisées pour Google Jobs.

**Acceptance criteria**

- [ ] **Bibliothèque de templates** par fonction (200+ ou sous-ensemble) — personnalisables.
- [ ] **Score d’inclusivité** : détection des termes genrés ou exclusifs; suggestions de remplacement.
- [ ] **SEO checker** : titre optimisé pour Google Jobs, densité de mots-clés, structure recommandée.
- [ ] **Prévisualisation multi-format** : aperçu sur LinkedIn, Indeed, site carrières.
- [ ] **A/B testing d’offres** (optional): deux versions testées, mesure des candidatures qualifiées.

**Technical notes**

- Templates: static list or DB `JobOfferTemplate` (role, title, description, skills). Inclusivity: keyword list + suggestions (or small ML). SEO: meta title length, schema.org JobPosting structure, keyword presence.
- UI: tab or section in offer form “Optimisation” with score + suggestions; preview iframes or mockups.

---

## 3. Smart Apply — candidature ultra-rapide — **High**

**Goal:** Réduire la friction : apply en 1 clic avec LinkedIn/GitHub; formulaire progressif; mobile-first; brouillon.

**Acceptance criteria**

- [ ] **Apply 1 clic avec LinkedIn / GitHub** : formulaire prérempli depuis le profil public (OAuth).
- [ ] **Formulaires progressifs** : questions de base d’abord; questions spécifiques si le profil correspond.
- [ ] **Candidature 100% mobile** : formulaire optimisé smartphone.
- [ ] **Sauvegarde de brouillon** : reprendre une candidature interrompue (lien persistant).
- [ ] **Questions personnalisées par poste** : en plus du formulaire standard (cf. screening).

**Technical notes**

- LinkedIn: Sign in with LinkedIn or Import Profile API (if available). GitHub: OAuth, fetch public profile and repos. Store in session or draft application; on submit create `JobApplication` + attach parsed data.
- Draft: `ApplicationDraft` (candidateId, jobOfferId, payload JSON, updatedAt); resume from same device or email link.
- Per-offer questions: see 04-screening-evaluation (knockout / custom questions).

---

## 4. Attribution & ROI par source — **Medium**

**Goal:** Savoir d’où vient chaque candidat pour optimiser les dépenses (UTM, coût par canal, qualité).

**Acceptance criteria**

- [ ] **Tracking UTM automatique** : chaque lien de candidature inclut source (utm_source, utm_medium, utm_campaign); stocké sur l’application.
- [ ] **Cost-per-application par source** : coût réel par canal (budget board / nombre de candidatures).
- [ ] **Qualité par source** : taux de conversion (sourcing → offre) par job board.
- [ ] **Dashboard budget recrutement** : dépensé vs alloué vs ROI par poste et par source.
- [ ] **Recommandations** : “Votre budget LinkedIn génère 3x moins de qualité qu’Indeed pour ce type de poste”.

**Technical notes**

- Add `source`, `utmSource`, `utmMedium`, `utmCampaign` (or single `applicationSource`) to `JobApplication`. Capture from query params on apply page.
- Cost: from `JobPosting` (board cost) or manual input per source. Analytics: aggregate by source → applications, shortlisted, hired; ROI = hired / cost.
- UI: analytics page or section “Sources” with table and simple charts.

---

## Implementation order (suggestion)

1. **UTM / source tracking** on apply — quick win; enables future ROI.
2. **Smart Apply** — LinkedIn/GitHub 1-click + draft; high impact on conversion.
3. **Job description builder** — templates + inclusivity + SEO checker.
4. **Multiposting** — start with 3–5 boards (e.g. Indeed, LinkedIn, WTTJ); expand.
5. **Attribution dashboard** — once multiposting and source data exist.
