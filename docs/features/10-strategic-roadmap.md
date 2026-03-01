# 10 — Strategic roadmap (Remote / Deel / Pebl)

**Source:** strategic_roadmap_conquerir_remote_deel_pebl.docx  
**Focus:** Conquer Remote, Deel, Pebl — 14 differentiating features, 5 phases, 24 months.

These features are **not yet implemented** (or only partially). They overlap with the non-IA catalog (e.g. analytics, contracts, candidate experience) but are framed as **differentiators** vs competitors.

---

## Current state (relevant)

- **UX:** Dashboard and flows exist; no dedicated “onboarding in &lt; 5 min” or “escalation to human in &lt; 2 min”.
- **Pricing:** No public modular pricing, ROI calculator, or SMB plan.
- **Mobile:** No native app (web only).
- **ATS:** Basic pipeline stages; no “full ATS” with Kanban, automations, scoring as in docx.
- **Contracts:** No 3-min contract generation, clause library, or e-signature.
- **Support:** No documented “Human-AI hybrid” or resolution SLA.
- **Skills:** Matching today is keyword/IA search; no “Skills Intelligence Engine” (skills graph, skill-job matching, gap assessment).
- **DEI:** Blind mode exists; no “Bias Shield”, DEI dashboard, or EU AI Act certification.
- **Analytics:** Basic blocks; no natural language queries or board-ready reports.
- **Candidate experience:** Applications and status visible; no “Candidate Journey Tracker”, feedback guarantee, or personalized company page as product.
- **Academy:** No “AI Recruiter Academy” or certification paths.

---

## 1. Agentic AI Recruiter — **Critical** (V1)

**Goal:** Un recruteur IA unifié qui orchestre tout du brief à la signature, sans intervention humaine sauf validation finale.

**Sub-features**

- **Brief-to-Hire Autopilot** : le recruteur décrit le poste en langage naturel; l’IA crée l’offre, cible les pays, lance le sourcing, pré-qualifie, planifie les entretiens.
- **AI Decision Memo** : pour chaque candidat avancé, mémo structuré (forces/faiblesses, risques rétention, compatibilité culturelle, recommandation).
- **Auto-Negotiation Assistant** : fourchette salariale optimale selon benchmarks locaux, budget, profil.
- **Parallel Pipeline Manager** : gestion de 50+ pipelines avec priorisation (urgence, budget, dispo managers).
- **Custom Agent Builder** (enterprise) : créer des agents métiers en no-code, connecteurs Slack, Teams, Zapier, API.

**Acceptance criteria (MVP)**

- [ ] Brief-to-Hire : input texte → génération offre (titre, description, critères) + suggestion de canaux.
- [ ] Decision memo : pour chaque candidat en étape “shortlist” ou “interview”, génération d’un mémo IA (résumé + recommandation).
- [ ] Auto-negociation : suggestion de fourchette à partir du poste + pays (données statiques ou API benchmarks).

**Technical notes**

- LLM for brief → offer, candidate summary → memo; store prompts and outputs. Negotiation: rule-based or API (e.g. compensation data provider). Custom agents: phase 2 (no-code builder + webhooks).

---

## 2. Skills Intelligence Engine — **Critical** (V2)

**Goal:** Recrutement par compétences réelles démontrées (projets, code, certifications), pas seulement diplômes/mots-clés.

**Sub-features**

- **Skills Graph** : graphe de compétences par candidat (GitHub, portfolio, certifs, tests, historique).
- **Skills-Job Matching** : matching entre compétences requises et démontrées; score 0–100 + explication.
- **Skill Gap Assessment** : pour un candidat proche, identifier le gap et estimer le temps de montée en compétence.
- **Internal Mobility First** : avant recrutement externe, scan de la base interne pour profils évoluables.
- **Skills Market Intelligence** : quelles compétences émergent, deviennent obsolètes, où sont les talents.

**Acceptance criteria (MVP)**

- [ ] Skills graph : extraction des compétences depuis CV/profil (et optionnellement GitHub) → liste structurée + niveau.
- [ ] Skills-job matching : pour une offre (skills_keywords ou champs dédiés), score de match par candidat avec explication courte.
- [ ] Gap assessment : différence entre compétences requises et détenues; texte “À combler : X, Y”.

**Technical notes**

- Skills: extend profile/offer with structured skills (e.g. taxonomy or free tags); matching = overlap + level. GitHub: OAuth, fetch repos/languages; map to skills. Internal mobility: search candidates with “open to opportunities” or internal flag; match to offer.

---

## 3. Human-AI Hybrid Support — **Critical** (V2)

**Goal:** Escalade transparente vers un humain en &lt; 2 min avec contexte complet; pas de bot qui tourne en rond.

**Sub-features**

- **Confidence-Gated Escalation** : l’IA ne répond que si confiance ≥ 95%; sinon “Je transfère à un expert” + brief auto (historique, problème, tentatives).
- **50+ Languages Verified** : réponses dans la langue locale validées par expert natif (optionnel).
- **Expert Network Routing** : routage vers le bon profil (juriste, paie, visa) selon le type de problème; temps d’attente estimé affiché.
- **Resolution SLA Dashboard** : taux de résolution 1ère réponse, délai moyen par type, NPS support — public.

**Acceptance criteria (MVP)**

- [ ] Dans le chat support (ou formulaire), si l’IA n’est pas sûre → bouton “Parler à un expert” et transfert avec résumé du contexte.
- [ ] Côté back-office : file de tickets avec contexte IA attaché; objectif &lt; 2 min pour prise en charge.
- [ ] Dashboard interne : délai moyen, résolution 1ère réponse (optionnel public).

**Technical notes**

- Chat: existing or new; store messages; before replying, LLM returns confidence or “escalate” flag. If escalate, create ticket with thread + summary, notify human. Dashboard: aggregate on ticket close and first-response time.

---

## 4. Transparent Modular Pricing — **Critical** (V1)

**Goal:** Tarification claire vs Deel ($599+/mois EOR) et Remote; capter le segment PME.

**Sub-features**

- **Pay-As-You-Grow** : pas de frais fixes; paiement selon fonctionnalités et nombre de workers actifs.
- **Live ROI Calculator** : “Si vous recrutez X personnes en Y pays, coût exact vs Deel vs Remote, économies annuelles”.
- **SMB Starter Plan** : plan &lt; 50 employés, fonctionnalités essentielles à prix accessible.
- **Transparent Fee Breakdown** : chaque transaction affiche détail (frais plateforme, bancaires, marge) — transparence maximale.

**Acceptance criteria (MVP)**

- [ ] Page pricing publique : au moins 2–3 plans (ex. Starter, Pro, Enterprise) avec prix et limites.
- [ ] Calculateur : champs “Nombre de personnes”, “Pays” → estimation coût mensuel + comparaison “vs Deel” (données statiques).
- [ ] Dans l’app (si abonnement) : page “Facturation” avec détail des frais par transaction (optionnel).

**Technical notes**

- Pricing page: static or CMS; calculator: front-end only with hardcoded or API rates. Backend: subscription and usage tracking (Stripe or similar); “fee breakdown” = itemized invoice.

---

## 5. Native Mobile-First Platform — **High** (V1–V2)

**Goal:** App native iOS/Android pour recruteurs et candidats (Deel critiqué pour l’absence d’app).

**Sub-features**

- **Recruiter Command Center** : pipeline, nouveaux candidats, approuver/rejeter, planifier entretiens, envoyer offres.
- **Candidate Digital Wallet** : documents, contrats, fiches de paie, avantages, historique.
- **Async Video Interviews** : entretiens vidéo asynchrones dans l’app; transcription + score IA.
- **Smart Push Notifications** : nouveau candidat qualifié, contrat en attente, deadline compliance.
- **Offline sync** (optional): consulter fiches sans réseau.

**Acceptance criteria (MVP)**

- [ ] PWA installable avec notifications push (recruiter + candidate) — minimal “app-like” without full native.
- [ ] Ou : app React Native / Expo avec écrans principaux (offres, candidatures, pipeline, profil candidat).
- [ ] Push : événements clés (nouvelle candidature, étape changée, contrat à signer).

**Technical notes**

- PWA: service worker, manifest, push (web Push API + backend). Native: React Native/Expo; reuse API; offline: cache critical data (e.g. pipeline for recruiter).

---

## 6. Hyperlocal Benefits — **High** (V2)

**Goal:** Avantages localisés par pays (retraite Inde, télémédecine France, etc.) vs perks US/startups uniquement.

**Acceptance criteria**

- [ ] Par pays (ou région) : liste d’avantages pertinents (santé, retraite, transport, etc.) avec liens ou descriptions.
- [ ] Côté offre : sélection d’avantages proposés pour le poste selon le pays.
- [ ] Candidat : voir les avantages par pays sur la fiche entreprise ou l’offre.

**Technical notes**

- Data: table `Benefit` (countryCode, category, name, description); `JobOffer.benefits` or `OfferBenefit` (offerId, benefitId). Enrich from external source or manual curation.

---

## 7. Bias Shield + EU AI Act — **High** (V3)

**Goal:** Conformité EU AI Act 2026; screening anonyme; rapport DEI; certification “compliant by design”.

**Sub-features**

- Screening anonyme (déjà détaillé en 04-screening-evaluation).
- **Rapport DEI** à chaque étape du pipeline.
- **Certification / rapport de conformité** généré pour les audits (EU AI Act).

**Acceptance criteria**

- [ ] Mode “anonymous until stage X” + rapport diversité par étape (voir 04).
- [ ] Document “Conformité IA” téléchargeable : périmètre du traitement IA, biais mitigés, droits candidats (anonymat, explication).

**Technical notes**

- Legal/compliance; template document + data from DEI pipeline and screening config. Store “last generated” and version.

---

## 8. Contract 3 min guaranteed — **Critical** (V1)

**Goal:** Génération de contrat conforme au droit local en 3 minutes (pays, poste, salaire); SLA; clause library.

**Sub-features**

- **3-Minute Contract Generation** : pays + poste + salaire → contrat conforme, langue locale, prêt signature.
- **Clause Intelligence** : 50k+ clauses validées par pays; sélection auto obligatoires/optionnelles.
- **Real-Time Legal Update** : mise à jour des templates quand la loi change; alerte clients impactés.
- **Multi-Party E-Signature** : eIDAS/ESIGN; workflow approbation, relances, audit trail.
- **Contract Lifecycle Manager** : renouvellements, modifications, fin période d’essai, alertes 30/60/90 jours.

**Acceptance criteria (MVP)**

- [ ] Formulaire : pays, poste, salaire, type (CDI/CDD/…) → génération PDF du contrat (template par pays) en &lt; 3 min.
- [ ] E-signature : intégration un fournisseur; signature candidat + entreprise; stockage du signé.
- [ ] Optionnel : alerte “Votre modèle [pays] a été mis à jour”.

**Technical notes**

- See 09-offers-contracts; “3 min” = SLA métier + monitoring. Clause library = phase 2 (legal partner or buy).

---

## 9. Natural Language Analytics — **Medium** (V2)

**Goal:** Poser des questions en français (ou autre langue) et obtenir graphiques + recommandations.

**Sub-features**

- **Natural Language Queries** (40+ langues) : “Quel recruteur a le meilleur taux de conversion ce trimestre ?” → rapport.
- **Recruiting Funnel Analytics** : conversion par recruteur, pays, canal; goulots + suggestions.
- **Candidate Experience Score** : délai réponse, qualité feedbacks, NPS; benchmarks.
- **Cost-Per-Hire Intelligence** : calcul + projections.
- **Board-Ready Reports** : PDF/PPT 1 clic.

**Acceptance criteria**

- [ ] Champ de recherche “Posez votre question” → mapping vers une requête prédéfinie (ex. meilleur recruteur, funnel par canal) → affichage graphique + texte.
- [ ] Export “Rapport COMEX” en PDF ou PPT avec données du mois.

**Technical notes**

- See 08-analytics; add NL layer (intents or LLM) that selects dashboard query and returns chart + summary.

---

## 10. Zero-Trust Security & Data Sovereignty — **Medium** (V3)

**Goal:** Hébergement EU garanti; RGPD autopilot; SOC 2 / ISO 27001; candidat voit ses données et exerce ses droits.

**Sub-features**

- **EU Data Residency** : données clients EU hébergées en Europe (France, DE, NL); certificats.
- **RGPD Autopilot** : consentement, rétention, droit à l’effacement, portabilité — automatisés.
- **Candidate Privacy Dashboard** : le candidat voit les données collectées et exerce ses droits en self-service.
- **SOC 2 Type II + ISO 27001** : certifications + rapports publics + pentest tiers.

**Acceptance criteria (MVP)**

- [ ] Page “Vie privée” candidat : “Données que nous détenons”; boutons “Télécharger mes données”, “Supprimer mon compte” (avec confirmation).
- [ ] Côté produit : rétention configurable (ex. supprimer candidatures après X mois); job pour effacement automatique.
- [ ] Documentation : “Données hébergées en EU” (selon déploiement réel).

**Technical notes**

- Privacy dashboard: API to list data scoped to user; export JSON/PDF; delete account + cascade. Retention: cron to anonymize or delete old applications per policy. Certifications = infra and process (hors scope dev seul).

---

## 11. AI Recruiter Academy — **Medium** (V5)

**Goal:** Former les recruteurs à l’IA; parcours certifiants; bibliothèque de cas; communauté.

**Sub-features**

- **Role-Based Learning Paths** : Recruteur IA niveau 1–3, Manager RH, Directeur Talent.
- **Live Use Case Library** : 500+ cas réels anonymisés (“Comment X a réduit son TTH de 60%”).
- **AI Prompt Engineering for HR** : formation à l’écriture de prompts (sourcing, screening, offres, négociation).
- **Community of Practice** : forums, webinaires, meetups, certification.

**Acceptance criteria (MVP)**

- [ ] Espace “Academy” ou “Formation” dans l’app : liste de modules (vidéos ou articles) + progression.
- [ ] Au moins 1 parcours “Recruteur IA niveau 1” avec 5–10 leçons et marquage “Complété”.
- [ ] Optionnel : badge/certificat téléchargeable après complétion.

**Technical notes**

- LMS-light: `Course`, `Lesson`, `UserProgress`; content in CMS or static. Certificate: PDF generated with user name and course name. Community = forum (Discourse, Circle) or external.

---

## 12. Candidate Experience Revolution — **Bonus** (V5)

**Goal:** Expérience candidat premium : parcours visible, page employeur personnalisée, assistant IA, feedback garanti.

**Sub-features**

- **Candidate Journey Tracker** : où en est le candidat, prochaine étape, date estimée, contact recruteur.
- **Personalized Company Page** : contenu dynamique (vidéo, témoignages, culture) selon le profil.
- **Smart Application Assistant** : l’IA aide à optimiser la candidature (conseils, lacunes à adresser, questions à préparer) sans fabriquer de faux candidat.
- **Feedback Guarantee** : tout candidat ayant eu au moins un entretien reçoit un feedback structuré (IA + validé recruteur).

**Acceptance criteria (MVP)**

- [ ] Candidat : sur “Mes candidatures”, timeline claire + “Prochaine étape : …” + contact (voir 06).
- [ ] Feedback : processus “Envoi du feedback sous 48h après entretien” (email avec template; recruteur peut personnaliser); optionnel IA pour proposer un brouillon.
- [ ] Assistant : sur la page de candidature, encart “Conseils pour ce poste” (IA à partir de l’offre et du profil).

**Technical notes**

- Journey: already pipelineStage; expose “next step” and ETA in copy. Feedback: reminder 48h after interview; template + optional LLM draft. Assistant: LLM “tips for this application” from job description + public profile.

---

## Phases (from docx)

| Phase | Period | Objective | Features |
|-------|--------|-----------|----------|
| V1 | M1–M4 | Foundation | Agentic AI Recruiter, UX mobile-first, Pricing modulaire, Contrat 3 min |
| V2 | M5–M8 | Disruption | Skills Intelligence, Hyperlocal Benefits, Support Human-AI, NL Analytics |
| V3 | M9–M12 | Compliance Edge | Bias Shield, RGPD Autopilot, DEI Dashboard, Zero-Trust |
| V4 | M13–M18 | Intelligence | Predictive Hiring, Churn Risk, Succession Planning, Market Timing |
| V5 | M19–M24 | Ecosystem | Integration Hub, Academy, Partner Marketplace, Candidate Experience |

---

## Implementation order (suggestion)

- **V1:** Offer letter + e-signature (09), Pricing page + ROI calculator (04), Contract generation 3 min (09), Agentic AI brief-to-offer + decision memo (10.1), Mobile PWA + push (10.5).
- **V2:** Skills graph + job matching (10.2), Human-AI support escalation (10.3), NL analytics intent-based (10.9), Hyperlocal benefits (10.6).
- **V3:** Bias Shield + DEI (04 + 10.7), RGPD autopilot + privacy dashboard (10.10).
- **V4–V5:** Predictive analytics, Academy, Candidate experience (10.11, 10.12).

Use with [01–09] for full picture; prioritise according to product and roadmap.
