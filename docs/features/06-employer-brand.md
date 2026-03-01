# 06 — Employer brand & careers

**Source:** recruiting_features_non_ia.html (Module 06)  
**Roadmap:** V1 (site carrières); V2 (communication, NPS).

## Current state

- **Companies:** Recruiter companies have profile (name, logo, etc.); candidates see company list and detail (`CompaniesList`, `CompanyDetailBlock`). No **white-label career site** (separate public site with jobs and employer branding).
- **Candidate communication:** In-app notifications; no **personalized email templates**, **SMS/WhatsApp**, or **candidate portal** with full status tracking.
- No **Glassdoor / employer reviews** widget or integration.

---

## 1. Site carrières white-label sans code — **Critical**

**Goal:** Site carrières professionnel 100% à l’image du client, sans mention de la plateforme; builder no-code.

**Acceptance criteria**

- [ ] **Builder no-code** : sections personnalisables (Culture, Avantages, Équipe, Témoignages, FAQ); upload photos/vidéos.
- [ ] **White-label total** : domaine client (ex. careers.client.com) ou sous-domaine; branding client uniquement.
- [ ] **Sections standard** pré-construites : Culture, Avantages, L’Équipe, Témoignages, FAQ.
- [ ] **Mobile & SEO** : score PageSpeed ≥90; schema.org JobPosting pour Google Jobs.
- [ ] **Multi-langue** : FR, EN, DE, ES selon les marchés (optional).

**Technical notes**

- Separate app or route: e.g. `/careers/[companySlug]` or subdomain. Data: company profile + “career site config” (sections, content blocks, theme). Builder UI for recruiters: drag sections, edit text, upload media. Render static or SSR from config.
- Domain: CNAME careers.client.com → your host; or path-based /careers/company.
- schema.org: JSON-LD JobPosting list on careers page; dynamic from published job offers.

---

## 2. Communication candidat personnalisée — **High**

**Goal:** Templates d’email avec variables; SMS natif; portail candidat; feedback structuré garanti; NPS candidat.

**Acceptance criteria**

- [ ] **Templates d’email** : variables (prénom, poste, entreprise, étape); pas de copier-coller manuel.
- [ ] **SMS natif** (et/ou WhatsApp) : toucher les candidats sur leur canal préféré.
- [ ] **Portail candidat** : espace où chaque candidat suit son avancée en temps réel (déjà partiellement couvert par “Mes candidatures” — enrichir avec étapes détaillées et prochain step).
- [ ] **Feedback structuré garanti** : tout candidat ayant eu un entretien reçoit un feedback motivé sous 48h (process + optional reminder).
- [ ] **Enquête NPS candidat** : micro-sondage après refus ou après embauche; mesure expérience candidat.

**Technical notes**

- Email templates: `EmailTemplate` (type: application_received, stage_change, rejection, feedback_request, etc.), body with placeholders {{firstName}}, {{jobTitle}}, etc. Send at key events (application, stage change, rejection).
- SMS: Twilio or similar; store phone on profile; opt-in. WhatsApp: Business API or partner (e.g. Tellent cited in doc).
- Portail: enhance candidate dashboard “Mes candidatures” with timeline, “Prochaine étape”, “Votre recruteur”. Already have pipelineStage — expose it clearly.
- NPS: short survey (e.g. “Notez votre expérience 0–10” + comment); store `CandidateNPS` (applicationId or candidateId, score, comment, createdAt). Trigger after rejection email or 30 days after hire.

---

## 3. Glassdoor & avis employeurs — **High**

**Goal:** Intégrer les avis Glassdoor / Indeed / Kununu sur la page carrières; monitoring; réponse aux avis.

**Acceptance criteria**

- [ ] **Widget d’avis** : note Glassdoor, Kununu (DACH), Indeed Reviews sur la page carrières.
- [ ] **Demande d’avis automatique** : email aux employés / ex-candidats pour laisser un avis après recrutement.
- [ ] **Monitoring** : alertes quand un avis négatif est publié.
- [ ] **Réponse guidée** : templates de réponse RH aux avis négatifs (e-réputation).

**Technical notes**

- Widget: embed Glassdoor/Indeed widget (script or iframe) on career site; configurable per company (company ID on external site). Or scrape/API if available (ToS).
- Request review: trigger email “Vous avez été recruté récemment — partagez votre expérience” with link to Glassdoor/Indeed.
- Monitoring: manual or integration if API exists; store “last checked” and alert on new low rating.
- Response templates: internal only (recruiter use); link to Glassdoor company page.

---

## Implementation order (suggestion)

1. **Email templates** with variables (application received, stage change, rejection) — quick win.
2. **Portail candidat** enhancement — clearer timeline and next step; reuse existing pipelineStage.
3. **Career site** — minimal version: public page per company with list of published jobs + company intro; then builder.
4. **NPS survey** — after rejection or hire; simple form + storage.
5. **SMS/WhatsApp** — after email templates; requires provider and opt-in.
6. **Glassdoor widget** — embed on career site; then review request and monitoring.
