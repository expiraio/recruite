# Feature implementation roadmap

This folder contains **implementation-ready feature specs** for the cvtheque recruiting platform. Each spec is derived from:

- **`../recruiting_features_non_ia.html`** — Recruiting Platform Feature Catalog (9 modules, 70+ features, 24‑month roadmap).
- **`../strategic_roadmap_conquerir_remote_deel_pebl.docx`** — Strategic roadmap vs Remote / Deel / Pebl (14 differentiating features, 5 phases).

Only **features not yet implemented** (or partially implemented) are documented here. Existing behaviour is summarized under "Current state" in each doc.

---

## Sources summary

| Source | Focus | Phases |
|--------|--------|--------|
| recruiting_features_non_ia.html | ATS, sourcing, jobs, screening, interviews, employer brand, collaboration, analytics, offers & contracts | V1→V5 (M1–M24) |
| strategic_roadmap_conquerir_remote_deel_pebl.docx | Conquer Remote/Deel/Pebl: AI recruiter, skills engine, support, pricing, mobile, DEI, contracts, analytics, academy, candidate experience | V1→V5 (M1–M24) |

---

## Current state (already in cvtheque)

- **Job offers**: Recruiter CRUD, publish, list; candidate browse, filters, AI search, apply, save.
- **Applications**: Status (saved/applied), `pipelineStage` (viewed, shortlisted, interview, offer, hired, rejected), list + update by recruiters; candidate view of own applications.
- **Companies**: List, detail, recruiter company form; link company ↔ offers.
- **Blind mode**: `blindMode` on applications; reveal identity by recruiter.
- **Referrals**: `TalentReferral` model (scout → candidate); no full "employee referral program" UI.
- **CV**: `cvParsingStatus` in schema; no full parsing/import flow documented.
- **Notifications**: Basic notifications; no structured outreach sequences.

**Not yet implemented**: Kanban pipeline view, automations/triggers, CV parsing/import, multiposting, scorecards, knockout questions, self-scheduling, async video, career site, offer letter generator, analytics dashboards, DEI reporting, and most strategic roadmap items (Agentic AI, Skills Intelligence, etc.).

---

## Feature docs index

| Doc | Module / theme | Priority | Source |
|-----|----------------|----------|--------|
| [01-ats-pipeline.md](./01-ats-pipeline.md) | ATS & pipeline (Kanban, automations, CV parsing, candidate file) | Critical | HTML catalog |
| [02-sourcing.md](./02-sourcing.md) | Sourcing (multi-source search, outreach, talent pools, referrals) | Critical / High | HTML catalog |
| [03-job-offers-distribution.md](./03-job-offers-distribution.md) | Job offers & distribution (multiposting, job builder, Smart Apply, attribution) | Critical / High | HTML catalog |
| [04-screening-evaluation.md](./04-screening-evaluation.md) | Screening & evaluation (knockout questions, scorecards, tests, anonymous screening) | Critical / High | HTML catalog |
| [05-interviews.md](./05-interviews.md) | Interviews (scheduling, async video, guides, interviewer kit) | Critical / High | HTML catalog |
| [06-employer-brand.md](./06-employer-brand.md) | Employer brand (career site, candidate communication, Glassdoor) | Critical / High | HTML catalog |
| [07-collaboration.md](./07-collaboration.md) | Collaboration (candidate space, approval workflow, AgencyHub) | Critical / High | HTML catalog |
| [08-analytics.md](./08-analytics.md) | Analytics (dashboard, cost-per-hire, DEI, forecasting) | Critical / High | HTML catalog |
| [09-offers-contracts.md](./09-offers-contracts.md) | Offers & contracts (offer letter, e-signature, handoff to onboarding) | Critical / High | HTML catalog |
| [10-strategic-roadmap.md](./10-strategic-roadmap.md) | Strategic differentiators (Agentic AI, Skills Intelligence, support, pricing, mobile, DEI, contracts, analytics, academy, candidate experience) | By phase | Docx roadmap |

---

## How to use these docs

- **Per feature**: Use the "Goals", "Acceptance criteria" and "Technical notes" to implement or refine the feature.
- **Roadmap**: Align with the phases in the HTML catalog (V1 Foundation → V5 Ecosystem) and the docx (V1→V5) for ordering.
- **Cross-reference**: Strategic doc [10-strategic-roadmap.md](./10-strategic-roadmap.md) overlaps with several module docs (e.g. analytics, candidate experience, contracts); use both for a full picture.
