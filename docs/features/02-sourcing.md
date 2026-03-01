# 02 — Sourcing

**Source:** recruiting_features_non_ia.html (Module 01)  
**Roadmap:** V2 Engagement (M5–M8) for outreach, talent pools, referrals.

## Current state

- **Recruiter search:** `SearchCandidatesBlock` — search candidates (profile/cv), filters, favorites, pipeline stage.
- No **multi-source candidate search** (LinkedIn, GitHub, etc.) from one interface.
- No **browser extension** to capture LinkedIn profile into pipeline.
- No **outreach sequences** (email/LinkedIn sequences with follow-ups, tracking).
- No **talent pools / viviers** with nurturing or “warmth” score.
- **Referrals:** `TalentReferral` model exists (scout → candidate); no full **employee referral program** (employee portal, referral links, bonuses tracking).

---

## 1. Multi-source candidate search — **Critical**

**Goal:** Rechercher des profils sur LinkedIn, GitHub, Stack Overflow, Behance, AngelList, Twitter/X et CVthèques depuis une seule interface.

**Acceptance criteria**

- [ ] **Boolean search** avancée (AND/OR/NOT) + filtres combinés (localisation, expérience, langue, industrie).
- [ ] **Extension navigateur** : capturer un profil LinkedIn en 1 clic et l’ajouter au pipeline (candidat + application pour une offre).
- [ ] **Base interne (Silver Medalists)** : rechercher en priorité dans les anciens candidats avant de sourcer externe.
- [ ] **Déduplication** : détecter si le profil existe déjà avant d’ajouter (email, LinkedIn URL).
- [ ] **Contact enrichi** : email pro, téléphone, profils sociaux découverts (optional, via enrichment API).

**Technical notes**

- External sources require APIs or scraping (ToS considerations); start with internal DB + one external (e.g. LinkedIn Recruiter API if available, or extension-only capture).
- Extension: store captured URL + basic fields; backend creates or matches candidate and application.
- Silver Medalists: filter “past applicants not hired” in search; tag or segment in DB.

---

## 2. Séquences d’outreach automatisées — **Critical**

**Goal:** Envoyer des séquences de messages personnalisés (email + LinkedIn) avec relances, tracking, A/B test.

**Acceptance criteria**

- [ ] **Séquences multi-étapes** configurables (ex: email J+0, relance J+3, message LinkedIn J+7, relance J+14).
- [ ] **Variables dynamiques** : prénom, entreprise actuelle, poste, compétence — messages personnalisés.
- [ ] **A/B testing** d’objets et de messages par cohorte.
- [ ] **Pause automatique** quand le candidat répond (plus de relance après réponse positive).
- [ ] **Tracking** : ouverture, clic, réponse, désabonnement — par séquence, recruteur, poste.

**Technical notes**

- New models: `OutreachSequence`, `OutreachStep`, `OutreachRecipient`, `OutreachEvent` (sent|opened|clicked|replied).
- Email: SendGrid/Resend with tracking pixels and link tracking. LinkedIn: via extension or API if available (limited).
- UI: recruiter creates sequence from template; assigns candidates to sequence; dashboard of stats.

---

## 3. Talent pools & viviers — **High**

**Goal:** Viviers segmentés par compétence/localisation/séniorité; nurturing automatique; score de chaleur; réactivation.

**Acceptance criteria**

- [ ] **Création de viviers** segmentés (compétence, localisation, séniorité, disponibilité).
- [ ] **Nurturing automatique** : newsletter offres, contenu marque employeur, événements — envoi programmé.
- [ ] **Score de chaleur** : candidats les plus engagés remontent dans les recommandations.
- [ ] **Réactivation** : quand un poste s’ouvre, notifier le vivier correspondant en 1 clic.
- [ ] **Statut “ouvert aux opportunités”** : candidats peuvent s’inscrire depuis leur portail.

**Technical notes**

- New model: `TalentPool` (name, filters or segment rules), `TalentPoolMember` (candidateId, poolId, joinedAt, lastEngagementAt, score).
- Nurturing: scheduled job sending emails to pool members; track opens/clicks for “warmth” score.
- Candidate self-service: toggle “open to opportunities” on profile; visible in recruiter search.

---

## 4. Programme de cooptation (referrals) — **High**

**Goal:** Portail employé pour voir les postes ouverts, partager un lien unique, suivre les filleuls; primes automatisées; dashboard manager.

**Acceptance criteria**

- [ ] **Portail cooptation employé** : voir les postes ouverts, partager un lien unique de cooptation, suivre le statut des filleuls.
- [ ] **Primes de cooptation** : déclenchement du paiement à l’embauche (après période d’essai) — configurable.
- [ ] **Partage 1 clic** : LinkedIn, WhatsApp, email depuis l’app (ou mobile).
- [ ] **Dashboard manager** : cooptations de l’équipe, primes engagées, statuts candidats.
- [ ] **Gamification** (optionnel) : classement des meilleurs coopteurs, badges.

**Technical notes**

- Existing `TalentReferral` links scout (User) to candidate; extend or add “EmployeeReferral” linking internal employee (User/Employee) to candidate + job offer + referral link.
- Referral link: e.g. `/apply/[offerId]?ref=[referralCode]`; store `referralCode` on application.
- Primes: config (amount, trigger: hired vs end_of_trial); report for finance; no payment execution required in first version (just “eligible” flag and amount).

---

## Implementation order (suggestion)

1. **Employee referral program** (portail + lien unique + suivi) — builds on existing TalentReferral; high impact.
2. **Outreach sequences** (email only first) — differentiator vs Deel/Remote.
3. **Talent pools** (segment + list + “open to opportunities”) — then nurturing and warmth score.
4. **Multi-source search** (internal + extension) — then boolean search and Silver Medalists.
5. **Extension navigateur** — dedicated project; can run in parallel.
