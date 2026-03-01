# 07 — Collaboration & hiring team

**Source:** recruiting_features_non_ia.html (Module 07)  
**Roadmap:** V2–V3 (collaborative space, approval workflow, AgencyHub).

## Current state

- **Recruiters** manage their offers and applications; no **shared comments/notes** on a candidate; no **approval workflow** for opening a job; no **agency/external recruiter** portal.
- **Team members:** `TeamMember` on job offers (schema); no detailed **collaborative space** or **vote/consensus** on candidates.

---

## 1. Espace collaboratif par candidat — **Critical**

**Goal:** Toute la discussion sur un candidat dans un seul fil sur sa fiche — pas sur Slack ni email.

**Acceptance criteria**

- [ ] **Commentaires avec @mention** : notifier un collègue directement sur la fiche candidat.
- [ ] **Notes privées vs partagées** : certaines notes visibles uniquement par les recruteurs, d’autres par le manager.
- [ ] **Décisions tracées** : qui a dit quoi, quand — audit trail des décisions de recrutement.
- [ ] **Partage de profil externe** : lien sécurisé pour envoyer le profil à un manager ou board — sans compte requis.
- [ ] **Vote et consensus** (optional): validation multi-approbateurs pour postes sensibles/senior.

**Technical notes**

- New: `CandidateNote` or `ApplicationNote` (applicationId, authorId, content, visibility: private|team|manager, createdAt). @mention: parse content for @userId, send notification. Private = only same-role or recruiter-only; team = all hiring team; manager = visible to manager.
- Share link: tokenized URL `/candidate-share/[token]` (read-only summary of candidate + application); token expiry and optional password.
- Vote: `ApplicationVote` (applicationId, userId, vote: yes|no|abstain, comment?); show “2 Yes, 1 No” and require consensus before move to offer.

---

## 2. Workflow d’approbation des postes — **High**

**Goal:** Avant d’ouvrir un poste, obtenir les approbations (manager, finance, DRH) via un workflow configurable.

**Acceptance criteria**

- [ ] **Workflow multi-niveaux** : chaîne d’approbation (ex. manager → finance → DRH) avant ouverture.
- [ ] **Brief de poste structuré** : formulaire standardisé (contexte, budget, timeline) à remplir avant ouverture.
- [ ] **Escalade automatique** : si pas de réponse sous 48h, remontée au niveau supérieur.
- [ ] **Historique des refus** : documenter pourquoi un poste a été refusé.
- [ ] **Headcount plan** (optional): rapprocher chaque ouverture du plan de recrutement annuel.

**Technical notes**

- New: `JobOfferApproval` (jobOfferId, status: draft|pending_approval|approved|rejected), `JobOfferApprovalStep` (approvalId, order, approverRole or userId, status, commentedAt, comment). On “Submit for approval”, create steps and notify first approver; on approve → next step or approved; on reject → offer stays draft, comment stored. Escalation: cron 48h after request, if pending → notify next level.
- Brief: extend JobOffer or add `JobOfferBrief` (context, budget, timeline, headcountRef?).

---

## 3. Agences & recruteurs externes (AgencyHub) — **High**

**Goal:** Collaborer avec des cabinets de recrutement sans leur donner un accès complet à l’ATS; portail dédié; suivi des soumissions et honoraires.

**Acceptance criteria**

- [ ] **Portail agence** : les chasseurs soumettent des candidats directement dans le pipeline sans voir les autres candidatures.
- [ ] **Brief de mission partagé** : l’agence voit les critères, conditions et timeline sans appel de briefing.
- [ ] **Tracking par agence** : nombre de candidats envoyés, retenus, embauchés.
- [ ] **Calcul des honoraires** : suivi des commissions dues selon les contrats.
- [ ] **Évaluation des agences** : noter la qualité des profils pour allouer les mandats futurs.

**Technical notes**

- New role or tenant: `Agency` (name, contact, contractTerms?), `AgencyUser` (userId, agencyId). Portal: agency logs in → sees only “their” submissions and job briefs they’re invited to. Submit candidate: create CandidateProfile (or link existing) + JobApplication with source “agency” and agencyId. Recruiter sees application with “Soumis par [Agency]”.
- Fees: `AgencyContract` (agencyId, jobOfferId or global, feeType: percentage|fixed, amount), `AgencyFee` (applicationId, amount, status: pending|paid). Report for finance.
- Rating: after hire or rejection, recruiter rates agency 1–5; store `AgencyRating`; show in agency list.

---

## Implementation order (suggestion)

1. **Espace collaboratif** — notes + @mention on application/candidate; then private vs shared visibility.
2. **Approval workflow** — draft → submit for approval → steps; essential for larger orgs.
3. **AgencyHub** — portail agence + soumission candidat + tracking; then fees and rating.
