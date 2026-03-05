# Simplified scope — CVthèque v1

**Goal:** Ship a clear, minimal product. One primary journey per role. No clutter.

---

## Principles

1. **One main action per screen** — e.g. Dashboard → “Complete your profile” or “Browse jobs”.
2. **Fewer menu items** — Core flows visible; advanced tools in “More” or secondary nav.
3. **Progressive disclosure** — Talent Broker, Deals, salary tools, etc. appear after core usage.

---

## Candidate — Core (must have for v1)

| Feature | Purpose |
|--------|---------|
| **Sign up / Sign in** | Email + password; optional OAuth later |
| **Dashboard** | One clear CTA: “Complete your profile” or “Browse jobs” |
| **Mon profil** | Name, contact, headline, location |
| **Mon CV** | Upload PDF + optional structured fields |
| **Offres d'emploi** | List, search, filters, apply |
| **Mes candidatures** | Status of applications |
| **Paramètres** | Email, password, account |
| **Aide** | Link to help/contact |

**Simplified nav (concept):**  
Accueil · Mon profil & CV · Offres · Mes candidatures · Paramètres · Aide

**Can be in “More” or later:** Offres enregistrées, Baromètre compétences, Annuaire entreprises, Talent Broker, Deals membres, Assistant IA, Outils (salaire, TJM, lettre de motivation, etc.), Statistiques, Notifications (keep but not prominent).

---

## Recruiter — Core (must have for v1)

| Feature | Purpose |
|--------|---------|
| **Sign up / Sign in** | Same as above |
| **Dashboard** | CTA: “Publish an offer” or “View applications” |
| **Fiche entreprise** | Company name, description, website |
| **Mes offres** | Create, edit, close job offers |
| **Candidatures reçues** | List, filter, contact candidates |
| **Recherche** | Search candidates (if plan allows) |
| **Paramètres** | Account, plan, billing |
| **Aide / Contact** | Support |

**Simplified nav (concept):**  
Accueil · Recherche · Mes offres · Candidatures · Entreprise · Paramètres · Aide

**Can be in “More” or later:** Favoris, Viviers, Séquences d’outreach, Réseau, Messages, Assistant IA, Talent Broker, Bounties, Deals, Reçus & factures, Statistiques.

---

## Admin — Core (v1)

- Dashboard overview  
- Users list (and basic actions)  
- Abonnements / plans  
- Demandes contact (enterprise)  
- Paramètres  

**Can be later:** Factures détaillées, Remboursements, Activité (logs), Deals membres (or keep minimal).

---

## What “simplify” means in the codebase

- **Sidebar:** Consider a “simple” mode: fewer accordions, only core links. Optional env flag `NEXT_PUBLIC_SIMPLE_NAV=true` to show reduced sidebar.
- **Dashboard:** One primary CTA per role; rest as secondary links or “Discover more”.
- **Onboarding:** After sign-up, redirect to “Complete your profile” (candidate) or “Add your company” (recruiter); single path, no branching until done.
- **Feature flags:** Optional: hide Talent Broker, Deals, part of Outils until v1.1.

No need to remove code: hide or group under “More” / “Outils” so v1 feels simple and focused.

---

## Go to publish

See **`PUBLISH.md`** at the project root for the deployment checklist and steps to publish.
