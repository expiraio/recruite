# 09 — Offers & contracts

**Source:** recruiting_features_non_ia.html (Module 09); strategic docx (Contract 3 min, E-signature).  
**Roadmap:** V1 (offer letter + e-signature); V2–V3 (handoff onboarding).

## Current state

- **Applications** can reach pipeline stage “offer” and “hired”; no **offer letter generator**, no **e-signature**, no **handoff to onboarding**.
- No contract generation or clause library (strategic docx).

---

## 1. Offer letter generator — **Critical**

**Goal:** Générer une lettre d’offre professionnelle depuis la fiche candidat en 2 minutes; préremplissage; approbation; expiration.

**Acceptance criteria**

- [ ] **Templates par type** : CDI, CDD, stage, alternance — clauses adaptées et conformité légale de base.
- [ ] **Préremplissage** depuis la fiche candidat : nom, poste, salaire, date de démarrage, avantages.
- [ ] **Approbation multi-niveaux** : validation manager + DRH avant envoi au candidat.
- [ ] **E-signature intégrée** : le candidat signe dans son portail — valeur légale eIDAS/ESIGN.
- [ ] **Délai d’expiration** : “Cette offre expire dans 5 jours”; relance automatique à J-1.

**Technical notes**

- New: `OfferLetter` (applicationId, templateId, status: draft|pending_approval|sent|signed|expired|withdrawn), `OfferLetterTemplate` (name, type: cdi|cdd|stage|alternance, bodyHtml with placeholders). Generate PDF or HTML from template + candidate/offer data; store PDF in blob. Send link to candidate; on sign via e-sign provider (DocuSign, HelloSign, or custom), update status and store signed document.
- Approval: reuse or extend approval workflow (see 07); “Send to candidate” creates OfferLetter and sends email with link.
- Expiry: cron daily; if sent and past expiry date, set expired; 1 day before expiry send reminder.

---

## 2. Handoff recrutement → onboarding — **High**

**Goal:** À l’acceptation de l’offre, déclencher automatiquement le processus d’intégration sans ressaisie.

**Acceptance criteria**

- [ ] **Offre acceptée → dossier onboarding** : toutes les données copiées en 1 clic (ou automatiquement).
- [ ] **Notification automatique** IT, Finance, Manager : chacun reçoit sa checklist dès l’acceptation.
- [ ] **Documents pré-remplis** : contrat de travail, déclarations légales depuis le profil.
- [ ] **Date de démarrage** trackée : alertes J-7, J-3, J-1 avant le premier jour.
- [ ] **Rapport d’embauche** automatique pour CFO/DRH avec tous les termes.

**Technical notes**

- On “Offer signed” (or manual “Mark as hired”): create OnboardingRecord (or similar) with candidate + offer + start date; trigger notifications to configurable roles (IT, manager, finance). If no full onboarding product, “handoff” = export package (PDF summary + data) and email to stakeholders.
- Checklist: simple list of tasks per role (e.g. “IT: create accounts”, “Manager: schedule intro”); mark done manually in first version.
- Start date: store on application or OfferLetter; cron J-7, J-3, J-1 to send reminders to manager and candidate.

---

## 3. Contract generation & clause library (strategic docx) — **Medium**

**Goal:** Génération de contrat 100% conforme au droit local en 3 minutes; bibliothèque de clauses; mise à jour légale; e-signature multi-parties.

**Acceptance criteria**

- [ ] **Génération en 3 min** : pays, poste, salaire → contrat conforme, langue locale, prêt pour signature.
- [ ] **Clause intelligence** : 50k+ clauses validées par pays; sélection automatique obligatoires/optionnelles.
- [ ] **Real-time legal update** : templates mis à jour quand la loi change; alerte aux clients impactés.
- [ ] **E-signature multi-parties** : workflow approbation, relances, audit trail (eIDAS/ESIGN).
- [ ] **Contract lifecycle** : renouvellements, modifications, fin période d’essai, augmentations programmées — alertes 30/60/90 jours.

**Technical notes**

- Heavy legal/compliance scope; consider partnership with legal tech or use existing provider (e.g. Remote, Deel contract engines). MVP: extend OfferLetter to “Contract” with country-specific template and placeholder clauses; full clause library and legal updates = phase 2.
- Lifecycle: store contract end date, renewal date; cron to trigger reminders and optional renewal workflow.

---

## Implementation order (suggestion)

1. **Offer letter** — template (1–2 types), préremplissage, PDF gen, send link to candidate.
2. **E-signature** — integrate one provider (DocuSign, HelloSign, or PandaDoc); capture signed doc and update status.
3. **Expiry and reminders** — configurable expiry; cron J-1.
4. **Approval** — manager/DRH approve before send (reuse 07 approval or simple flag).
5. **Handoff to onboarding** — on signed: create onboarding record, notify IT/manager/finance, export package; then checklist and start-date reminders.
6. **Contract generation & clause library** — after offer letter works; consider buy vs build for legal content.
