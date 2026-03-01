# 08 — Analytics & reporting

**Source:** recruiting_features_non_ia.html (Module 08); strategic docx (Natural Language Analytics).  
**Roadmap:** V1 (dashboard de base); V4 (cost-per-hire, DEI, prévisions); docx (NL analytics).

## Current state

- **Recruiter analytics:** `RecruiterAnalyticsBlock` — basic stats (views, applications, etc.). **Candidate analytics:** `CandidateAnalyticsBlock`. No **real-time recruitment dashboard**, **cost-per-hire**, **DEI analytics**, or **forecasting**.
- No **funnel conversion** (applications → shortlisted → interview → offer → hired) or **time-to-hire** by role/recruiter.
- No **natural language** query on recruiting data (strategic docx).

---

## 1. Dashboard recrutement temps réel — **Critical**

**Goal:** Vue synthétique de l’activité recrutement en cours et passée; métriques clés sans export manuel.

**Acceptance criteria**

- [ ] **Time-to-hire & time-to-fill** par poste, département et recruteur — avec tendance.
- [ ] **Funnel de conversion** : candidatures → qualifiés → entretiens → offres → embauchés; taux à chaque étape.
- [ ] **Postes ouverts vs fermés** : statut en temps réel, jours écoulés.
- [ ] **Volume par source** : LinkedIn, Indeed, cooptation, site carrières — comparaison.
- [ ] **Candidats en attente d’action** : bloqués depuis plus de X jours sans réponse — alerte manager.

**Technical notes**

- Aggregate from existing data: JobOffer (status, publishedAt, closedAt), JobApplication (createdAt, pipelineStage, pipelineStageUpdatedAt). Time-to-hire = closedAt − firstApplicationCreatedAt for hired. Funnel: count by pipelineStage; conversion = stage N+1 / stage N.
- New dashboard page: `/dashboard/analytics` or `/dashboard/recruitment-analytics` with cards and charts (e.g. Recharts). Filters: date range, recruiter, department (if exists).
- Stale alert: applications where pipelineStage not in (hired, rejected) and last update > 5 days; list or badge.

---

## 2. Cost-per-hire & ROI du recrutement — **High**

**Goal:** Coût réel par recrutement (job boards + temps recruteur + agences); benchmark; rapport COMEX.

**Acceptance criteria**

- [ ] **Coût total automatique** : budget sponsoring + coût temps recruteur + honoraires agences — calcul en temps réel.
- [ ] **Benchmark sectoriel** (optional): comparer votre cost-per-hire au marché.
- [ ] **ROI par source** : quel canal rapporte le meilleur ratio qualité/coût par type de poste.
- [ ] **Rapport COMEX exportable** : PDF ou PowerPoint en 1 clic — état du mois, tendance, recommandations.
- [ ] **Budget vs réalisé** : dépenses de recrutement vs budget annuel.

**Technical notes**

- Cost: from JobPosting (board cost), AgencyFee, and estimated “recruiter time” (e.g. average hours per hire × hourly cost). Store `RecruitmentCost` (jobOfferId or applicationId, source, amount, type: board|agency|internal). Cost-per-hire = total cost for hired / number hired in period.
- Export: generate PDF/PPT from dashboard data (e.g. react-pdf, pptx lib, or server-side template).
- Budget: `RecruitmentBudget` (year, department?, amount); compare to sum of costs.

---

## 3. Analytics DEI & reporting diversité — **High**

**Goal:** Taux de diversité par étape du pipeline; collecte volontaire GDPR-compliant; objectifs DEI; export réglementaire.

**Acceptance criteria**

- [ ] **Taux de diversité par étape** : voir si certains groupes sont filtrés à une étape (goulot).
- [ ] **Comparaison genre par poste** : candidatures vs embauches (hommes/femmes).
- [ ] **Collecte volontaire** : GDPR-compliant, anonyme, opt-in pour les candidats.
- [ ] **Objectifs DEI** trackés : cibles de diversité et progression.
- [ ] **Export réglementaire** : rapport pour BDES, Index égalité pro (France).

**Technical notes**

- Voluntary fields on application or profile: gender, age range, disability, etc.; stored only if candidate consents; used only in aggregate. New: `DiversityData` (applicationId, gender?, ageRange?, etc.) with consent flag.
- Aggregate by pipelineStage: count by gender (and other dimensions); show funnel with breakdown. Identify stage where diversity drops.
- Goals: `DEIGoal` (jobOfferId or company, dimension, targetPercentage, deadline); compare actual hire rate to target.
- Export: template for French legal reports (BDES, index égalité); fill from aggregated data.

---

## 4. Prévisions & capacity planning — **Medium**

**Goal:** Prédire combien de temps pour pourvoir X postes avec Y recruteurs; alerte bottleneck.

**Acceptance criteria**

- [ ] **Projection de clôture par poste** : date estimée de fin de recrutement selon le rythme actuel du pipeline.
- [ ] **Charge recruteur simulée** : si on ouvre 10 postes en janvier, combien de recruteurs en plus ?
- [ ] **Saisonnalité** : tendances historiques pour optimiser les périodes de publication.
- [ ] **Alerte bottleneck** : étape qui ralentit le plus le pipeline global.

**Technical notes**

- Projection: average time per stage from historical data; estimate “days to hire” from current stage. Display “Estimated close: [date]”.
- Capacity: average applications per recruiter per month; open positions / that = “recruiters needed”. Simple heuristic.
- Bottleneck: stage with longest average dwell time or highest drop-off; highlight in dashboard.

---

## 5. Natural language analytics (strategic docx) — **Medium**

**Goal:** Poser des questions en français (ou autre langue) et obtenir des graphiques et recommandations.

**Acceptance criteria**

- [ ] **Requêtes en langage naturel** (40+ langues) : “Quel recruteur a le meilleur taux de conversion ce trimestre ?” → rapport généré.
- [ ] **Recruiting funnel analytics** : taux de conversion par recruteur, pays, canal — avec goulots et suggestions.
- [ ] **Candidate experience score** : délai de réponse, qualité des feedbacks, NPS — avec benchmarks.
- [ ] **Cost-per-hire intelligence** : calcul + projections budgétaires.
- [ ] **Rapports board-ready** : génération 1 clic en PDF/PPT.

**Technical notes**

- NL interface: user types question; backend maps to query (e.g. “best recruiter conversion” → aggregate by recruiter, sort by conversion rate). Use LLM to translate question to structured query or use predefined intents.
- Expose same metrics as dashboard but via conversational API; return chart config + summary text. Store “board-ready” template and fill with current data on export.

---

## Implementation order (suggestion)

1. **Dashboard temps réel** — funnel, time-to-hire, postes ouverts, volume par source; reuse existing data.
2. **DEI analytics** — voluntary fields + consent; funnel by diversity; then goals and export.
3. **Cost-per-hire** — once multiposting and agency fees exist; then ROI par source.
4. **Export COMEX** — PDF/PPT from dashboard.
5. **Prévisions & bottleneck** — after enough historical data.
6. **Natural language** — after dashboard and metrics stable; LLM or intent-based.
