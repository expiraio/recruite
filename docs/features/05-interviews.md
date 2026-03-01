# 05 — Interviews

**Source:** recruiting_features_non_ia.html (Module 05)  
**Roadmap:** V1 (self-scheduling); V2 (async video); V3 (interviewer kit).

## Current state

- **Applications** have pipeline stages including “interview”; no **scheduling** (recruiters and candidates coordinate outside the app).
- No **async video interviews**; no **structured interview guides**; no **interviewer kit** for non-recruiters.
- No calendar sync or booking links.

---

## 1. Scheduling intelligent — zéro aller-retour — **Critical**

**Goal:** Le candidat choisit un créneau parmi les dispos du panel; sync Google/Outlook; rappels; reprogrammation en 1 clic.

**Acceptance criteria**

- [ ] **Lien de self-scheduling** : le candidat reçoit un lien et choisit un créneau parmi les disponibilités réelles du panel.
- [ ] **Sync bidirectionnel** Google Calendar / Outlook / iCal — créneaux à jour en temps réel.
- [ ] **Planification de panels** : trouver le premier créneau où tous les membres du panel sont disponibles (optional).
- [ ] **Rappels automatiques** : email + SMS 24h et 1h avant l’entretien (candidat + interviewers).
- [ ] **Reprogrammation en 1 clic** : le candidat peut reporter; nouveau créneau proposé automatiquement.

**Technical notes**

- Use a booking provider (Cal.com, Calendly, or custom): recruiter sets availability (or sync from calendar); candidate sees slots; on book create `Interview` (applicationId, type, scheduledAt, location/link, attendees). Sync back to calendar via provider or Google/Outlook API.
- New model: `Interview` (applicationId, stage, scheduledAt, duration, meetingUrl, calendarEventId?), `InterviewParticipant` (interviewId, userId, role: interviewer|candidate).
- Reminders: cron job 24h and 1h before; send email + optional SMS (Twilio).

---

## 2. Entretiens vidéo asynchrones — **High**

**Goal:** Le candidat répond en vidéo à des questions à son rythme; le recruteur regarde et note plus tard; idéal pour présélection.

**Acceptance criteria**

- [ ] **Questions vidéo configurables** : 3–5 questions enregistrées par le recruteur, présentées au candidat.
- [ ] **Délai et tentatives** : ex. 3 jours pour répondre, 2 tentatives par question.
- [ ] **Review intégré** : visionner, noter, commenter dans l’ATS (sans télécharger).
- [ ] **Partage avec le manager** : lien de review pour quelqu’un sans compte (optional).
- [ ] **Transcription automatique** : texte de chaque réponse pour recherche et documentation.

**Technical notes**

- Record video: use browser MediaRecorder or third-party (e.g. HireVue, Spark Hire, or custom with S3 + transcode). Store: `AsyncVideoQuestion` (jobOfferId or interviewPlanId, order, questionText, maxAttempts, deadlineDays), `AsyncVideoResponse` (applicationId, questionId, videoUrl, transcript?, recordedAt).
- UI candidate: after stage “async_video”, show questions one by one; record and upload. UI recruiter: play list of responses per candidate; add rating/comment.
- Transcription: Whisper API or similar; store alongside video.

---

## 3. Guides d’entretien structurés — **High**

**Goal:** Chaque intervieweur sait quelles questions poser, dans quel ordre; lié aux scorecards.

**Acceptance criteria**

- [ ] **Guides par compétence** : 3–5 questions comportementales par critère à évaluer.
- [ ] **Questions STAR** suggérées (Situation-Tâche-Action-Résultat).
- [ ] **Visibles sur mobile** pendant l’entretien.
- [ ] **Prise de notes intégrée** : noter les réponses dans le guide, lié à la scorecard.
- [ ] **Bibliothèque de questions** partagée (équipe).

**Technical notes**

- New: `InterviewGuide` (jobOfferId or roleId), `InterviewGuideQuestion` (guideId, criterionId?, questionText, order, starHint?). Link to ScorecardCriterion. UI: on application or interview detail, show “Guide pour cet entretien” with questions; notes field per question → save to ScorecardEvaluation or InterviewNote.
- Library: global or per-company list of questions; attach to guide by drag-and-drop or search.

---

## 4. Kit intervieweur pour non-recruiters — **Medium**

**Goal:** Le manager reçoit un lien unique; vue candidat + guide + formulaire de feedback simple; pas besoin de compte ATS complet.

**Acceptance criteria**

- [ ] **Accès simplifié** : lien magique — pas de compte ni formation ATS.
- [ ] **Vue candidat préparée** : CV, notes recruteur, guide d’entretien sur une seule page épurée.
- [ ] **Soumission de feedback guidée** : formulaire avec critères à évaluer; commentaire obligatoire.
- [ ] **Délai de feedback** : rappel automatique si pas soumis sous 48h.
- [ ] **Formation micro en contexte** : “Comment évaluer ce critère ?” dans le formulaire.

**Technical notes**

- Tokenized link: `/interview-feedback/[token]` where token = secure id (InterviewParticipant or dedicated InterviewFeedbackToken). Page: candidate summary + guide + scorecard form; submit → create ScorecardEvaluation and mark “feedback submitted”. No login; token one-time or limited validity.
- Reminder: cron 48h after interview; if no feedback, send email to interviewer with link again.

---

## Implementation order (suggestion)

1. **Self-scheduling** — biggest time-saver; integrate Cal.com or Calendly first.
2. **Structured interview guides** — link to scorecards; simple CRUD + display.
3. **Interviewer kit** (link + feedback form) — improves manager experience.
4. **Async video** — more complex; consider external provider (HireVue, etc.) or minimal MVP (record + upload + play).
5. **Panel scheduling** — after self-scheduling works for single interviewer.
