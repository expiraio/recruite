# 04 — Screening & evaluation

**Source:** recruiting_features_non_ia.html (Module 04)  
**Roadmap:** V1 (scorecards, knockout); V3 (screening anonyme); strategic docx (Bias Shield, DEI).

## Current state

- **Applications:** Recruiters can set `pipelineStage` (viewed, shortlisted, interview, offer, hired, rejected) and see candidate profile. No **knockout questions** at apply time; no **scorecards**; no **anonymous screening** mode.
- **Blind mode:** Candidate can apply with `blindMode`; recruiter can reveal identity. No full “blind CV” flow where name/photo/age are hidden until a chosen stage.
- **Match score:** Optional match score between candidate and offer (used in lists); no structured **scorecards by criteria** or **DEI reporting**.

---

## 1. Knockout questions & pre-screening auto — **Critical**

**Goal:** Questions éliminatoires configurables; réponses qui disqualifient automatiquement; email de rejet courtois.

**Acceptance criteria**

- [ ] **Questions oui/non (ou choix)** éliminatoires par offre : ex. “Avez-vous le droit de travailler en France ?” → Non → rejet auto.
- [ ] **Score automatique** par critères (expérience, compétence, localisation) — pondération configurable; score global.
- [ ] **Tests de compétences intégrés** (QCM, cas pratique, personnalité) dans le flow de candidature — optional.
- [ ] **Emails automatiques aux non-qualifiés** : rejet respectueux envoyé instantanément.

**Technical notes**

- New: `ScreeningQuestion` (jobOfferId, question text, type: yes_no | multiple_choice, knockoutValues: e.g. ["No"], weight?). `ApplicationScreeningAnswer` (applicationId, questionId, value). On submit application, evaluate knockout → if match, set stage “rejected” and send email.
- Scoring: define criteria (e.g. experience years, skills match); auto-compute from profile + answers; store `screeningScore` on application.

---

## 2. Scorecards structurés par poste — **High**

**Goal:** Chaque candidat évalué sur les mêmes critères (structured hiring); grille partagée; calibration.

**Acceptance criteria**

- [ ] **Scorecards par poste** : 5–8 critères (compétences, comportements) définis pour chaque rôle.
- [ ] **Grille partagée** : tous les interviewers voient et remplissent la même scorecard.
- [ ] **Évaluation 4 niveaux** : Strong Yes / Yes / No / Strong No + commentaire obligatoire.
- [ ] **Rapport de calibration** : voir les divergences entre évaluateurs avant décision finale.
- [ ] **Attribution de critères par intervieweur** : chaque personne n’évalue que les critères liés à son expertise (optional).

**Technical notes**

- New: `ScorecardTemplate` (jobOfferId or roleId), `ScorecardCriterion` (name, description, weight?), `ScorecardEvaluation` (applicationId, evaluatorId, criterionId, rating: strong_yes|yes|no|strong_no, comment). UI: on application detail or interview feedback form; summary view for calibration.
- Link to interview guides (see 05-interviews).

---

## 3. Tests techniques & assessments intégrés — **High**

**Goal:** Tests de code, cas pratiques, personnalité intégrés au pipeline; résultats sur la fiche candidat.

**Acceptance criteria**

- [ ] **Tests de code** : envoi automatique quand le candidat passe à l’étape “Test technique”; résultat importé ou saisi.
- [ ] **Bibliothèque de cas pratiques** par secteur (finance, marketing, design, produit).
- [ ] **Tests de personnalité / soft skills** (MBTI, Big Five, DISC) — résultats interprétés (optional).
- [ ] **Intégrations tierces** : TestGorilla, HackerRank, Codility, Vervoe — résultats importés (webhook or manual).
- [ ] **Comparaison entre candidats** : tableau des résultats de tests côte à côte.

**Technical notes**

- New: `Assessment` (jobOfferId, type: technical|case|personality, provider: internal|hackerrank|…), `AssessmentResult` (applicationId, assessmentId, score, details JSON, completedAt). Trigger: when pipelineStage → “technical_test”, send link or trigger external assessment; on callback or manual entry, store result.
- UI: block on application detail “Tests”; comparison table in offer applications list.

---

## 4. Screening anonyme — mode anti-biais — **Differentiator**

**Goal:** Masquer nom, genre, photo, nationalité, âge lors de la présélection; scoring neutre; rapport DEI.

**Acceptance criteria**

- [ ] **Blind CV mode** : nom, photo, âge, adresse masqués jusqu’à l’étape d’entretien téléphonique (ou configurable).
- [ ] **Scoring neutre** : critères d’évaluation définis avant de voir les candidats; score affiché sans identité.
- [ ] **Rapport DEI automatique** : taux de diversité à chaque étape du pipeline; détection des goulots.
- [ ] **Certification EU AI Act** : rapport de conformité généré pour les audits (optional).

**Technical notes**

- Extend existing `blindMode`: instead of “candidate chooses”, add “anonymous until stage X” per offer (e.g. until “interview”). In Kanban and list, show only initials, score, and non-identifying fields until stage X; “Reveal identity” unlocks full profile.
- DEI: voluntary opt-in fields (gender, ethnicity, etc.) — GDPR compliant; aggregate stats per stage (applications → shortlisted → interview → offer → hired). New analytics view “DEI pipeline”.
- Strategic docx: “Bias Shield” + EU AI Act compliance as differentiator.

---

## Implementation order (suggestion)

1. **Knockout questions** at apply — immediate filter; simple to add.
2. **Scorecards** (template + evaluations per application) — core structured hiring.
3. **Screening anonyme** (anonymous until stage + DEI report) — differentiator; build on existing blind mode.
4. **Tests techniques** — integration with one provider (e.g. TestGorilla) or internal QCM first.
5. **Calibration report** — once scorecards and multiple evaluators exist.
