# 01 — ATS & Pipeline

**Source:** recruiting_features_non_ia.html (Module 02)  
**Roadmap:** V1 Foundation (M1–M4)

## Current state

- Applications have `pipelineStage`: viewed, shortlisted, interview, offer, hired, rejected (stored and editable in `RecruiterApplicationsList`, `OfferApplicationsBlock`).
- No **Kanban view** — recruiters see lists/tables, not drag-and-drop columns.
- No **automations/triggers** on stage change or time delays.
- Schema has `CvParsingStatus` on candidate profile; no end-to-end **CV parsing/import** flow.
- Candidate profile and application detail exist; no **enriched candidate file** with full timeline, past applications, custom fields, attachments.
- No **recruiter mobile app** (web only).

---

## 1. Pipeline Kanban personnalisable — **Critical**

**Goal:** Vue Kanban drag-and-drop où chaque colonne = une étape du processus, personnalisable par rôle/département/type de recrutement.

**Acceptance criteria**

- [ ] Colonnes = étapes du pipeline; étapes **configurables** (créer, renommer, réordonner) par template de poste ou globalement.
- [ ] Pipeline peut différer par **template de poste** (ex: stage dev vs commercial).
- [ ] Cartes candidats déplaçables entre colonnes; mise à jour `pipelineStage` (et API) persistée.
- [ ] Indicateurs sur la carte : âge dans l’étape, score, actions en attente (optionnel).
- [ ] Filtres : recruteur, source, score, localisation, date d’entrée.
- [ ] Bulk actions : déplacer, rejeter, envoyer email à N candidats.

**Technical notes**

- Reuse existing `pipelineStage` enum/values; consider `PipelineTemplate` or `JobOffer.pipelineConfig` (JSON or separate table) for per-role steps.
- New page or tab: e.g. `/dashboard/offers/[id]/pipeline` with Kanban (e.g. dnd-kit or similar).
- API: `PATCH /api/recruiters/job-offers/[id]/applications/[applicationId]` already supports `pipelineStage`; add bulk PATCH for multiple applications.

---

## 2. Automatisations & triggers no-code — **Critical**

**Goal:** Chaque action dans le pipeline peut déclencher une automatisation (emails, notifications, déplacements).

**Acceptance criteria**

- [ ] Triggers par **changement d’étape** (ex: “Quand candidat → Entretien technique, envoyer email de préparation”).
- [ ] **Délais programmables** (ex: “Si candidat en Screening depuis 5 jours sans action, alerter le recruteur”).
- [ ] Workflows **conditionnels** (ex: “Si score ≥ 80, déplacer automatiquement à l’étape suivante”) — optionnel V2.
- [ ] Notifications : Slack, email, SMS — configurable par rôle (recruteur, manager, RH).
- [ ] Modèles d’automatisation prêts (30+ templates) ou au moins 5–10 cas courants.

**Technical notes**

- New model: e.g. `PipelineAutomation` (offerId or templateId, trigger: stage_entered | stage_stale, sourceStage, targetStage?, actions: send_email | notify_slack | notify_internal, config JSON).
- Cron or queue job to evaluate “stage_stale” and send alerts.
- Email: reuse existing notification system or integrate SendGrid/Resend; Slack: webhook.

---

## 3. Parsing de CV & import automatique — **High**

**Goal:** Importer un CV (PDF/Word) ou LinkedIn — fiche candidat créée avec champs extraits; déduplication.

**Acceptance criteria**

- [ ] **Parsing 20+ langues** : extraction nom, email, téléphone, expériences, formations, compétences, langues.
- [ ] **Import CSV/Excel** en masse (ex: 500 CVs) depuis salon ou CVthèque externe.
- [ ] **Drag-and-drop CV** sur une page ATS → création fiche candidat en quelques secondes.
- [ ] **Liaison au poste** : candidat importé assigné au bon poste selon le contexte (e.g. depuis la fiche offre).
- [ ] **Détection de doublons** : alerte si email ou profil LinkedIn existe déjà.

**Technical notes**

- Schema already has `cvParsingStatus`; add fields or use existing `CandidateProfile` for parsed data.
- Parsing: use a third-party API (e.g. Affinda, Sovren, or open-source) or internal service; store raw + normalized fields.
- Import UI: recruiter page “Importer des candidats” with file upload + mapping CSV columns → fields; background job for bulk.

---

## 4. Fiche candidat enrichie & historique complet — **High**

**Goal:** Timeline complète des interactions, candidatures passées, champs personnalisés, pièces jointes.

**Acceptance criteria**

- [ ] **Timeline** : chaque email, appel, note, entretien, feedback dans l’ordre chronologique sur la fiche candidat.
- [ ] **Candidatures passées** : voir si le candidat a déjà postulé (autre offre) et ce qui s’est passé.
- [ ] **Champs personnalisés** illimités par poste ou globalement.
- [ ] **Tags/labels** flexibles pour catégoriser les candidats.
- [ ] **Pièces jointes** : CV, portfolio, lettre de motivation, résultats de tests attachés à la fiche.

**Technical notes**

- Timeline: new table `CandidateActivity` or reuse/expand events (applications, pipeline changes, notes). Notes: new `ApplicationNote` or `CandidateNote` with type (email|call|note|feedback).
- Custom fields: `CustomFieldDefinition` + `CustomFieldValue` (entity: candidate or application).
- Attachments: store in blob storage (S3/R2); link to candidate or application.

---

## 5. Application mobile native recruteur — **Medium**

**Goal:** App mobile (iOS/Android) pour recruteurs : pipeline, déplacer/rejeter/commenter, notifications push.

**Acceptance criteria**

- [ ] Pipeline visible et actions (déplacer, rejeter, commenter) depuis l’app.
- [ ] Notifications push : nouveau candidat qualifié, réponse à un message, feedback manager requis.
- [ ] Écoute de messages vocaux / review de vidéos d’entretien asynchrone (si feature existante).
- [ ] Synchronisation offline optionnelle (fiches consultables sans réseau).

**Technical notes**

- Separate React Native / Expo or native app; or PWA with push and install prompt. Strategic roadmap (docx) emphasizes native app as differentiator vs Deel.
- API: reuse existing REST or add dedicated mobile endpoints if needed.

---

## Implementation order (suggestion)

1. **Kanban** (reuse existing pipelineStage) — unblocks recruiters’ main workflow.
2. **Fiche candidat enrichie** (timeline + notes + attachments) — improves daily use.
3. **Parsing CV + import** — reduces manual data entry.
4. **Automatisations** — after Kanban and stages are stable.
5. **Mobile app** — after core ATS is solid.
