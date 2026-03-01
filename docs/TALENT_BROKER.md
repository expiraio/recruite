# Talent Broker Network — Concept & Implémentation

**Idée centrale :** Tout le monde peut recommander des candidats et être rémunéré au succès (Refer & Earn), avec des niveaux Scout, des micro-récompenses et des bounties publiés par les entreprises.

---

## 1. Vue d’ensemble du flux d’argent

```
ENTREPRISE paie la plateforme (abonnement + commission au recrutement ou bounty)
                    │
                    ▼
            ┌───────────────┐
            │  PLATEFORME   │  Prend sa part, redistribue
            └───────────────┘
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
     SCOUT      CANDIDAT    SCOUT PARRAIN
   (referral)   (prime)     (réseau 2 niveaux max)
```

- **Entreprise** : abonnement (Starter / Growth / Scale / Enterprise) + commission au recrutement **ou** bounty en escrow.
- **Scout** : micro-gains à chaque étape (profil soumis, entretien, offre, etc.) + commission principale après période d’essai validée (ex. J+90).
- **Candidat** : prime de bienvenue versée à J+90.
- **Scout parrain** : pourcentage sur les commissions des scouts qu’il a recrutés (2 niveaux max, anti-MLM).

---

## 2. Ce que paie l’entreprise

### 2.1 Abonnement (revenus récurrents)

| Plan        | Prix       | Contenu type                                      |
|------------|------------|---------------------------------------------------|
| Starter    | 199 €/mois | 3 offres, 5 contacts, 0 bounty                    |
| Growth     | 599 €/mois | 10 offres, 20 contacts, 2 bounties actifs        |
| Scale      | 1 499 €/mois | Offres/contacts illimités, bounties illimités   |
| Enterprise | Sur devis  | API, SSO, SLA, formation                          |

### 2.2 Commission au succès (pay per hire)

- **Calcul :** `Commission = Salaire annuel × Taux` (selon plan : Starter 12 %, Growth 10 %, Scale 8 %, Enterprise 6 %).
- **Freelance :** 3 % du premier contrat (TJM × jours).
- **Exemples :** Dev Junior 35 k€ × 12 % = 4 200 € ; Dev Senior 65 k€ × 10 % = 6 500 € ; Lead 90 k€ × 8 % = 7 200 €.

### 2.3 Bounties (urgence)

- L’entreprise dépose un montant en **escrow** (ex. 1 500–8 000 € selon profil).
- Ce bounty **remplace** la commission au succès pour ce poste.
- Si pas de recrutement avant la deadline → remboursement intégral.
- Avantage : coût maîtrisé et engagement court (ex. 15 jours).

---

## 3. Rémunération du scout

### 3.1 Répartition d’une commission (ex. 6 500 € pour un Dev Senior 65 k€)

- **Plateforme :** 50 % = 3 250 €  
- **Scout :** 35 % = 2 275 €  
- **Candidat :** 10 % = 650 € (prime de bienvenue à J+90)  
- **Scout parrain :** 5 % = 325 € (si scout recruté par un autre scout, 2 niveaux max)

### 3.2 Calendrier de paiement scout

| Étape                      | Délai   | Montant type | Condition                          |
|---------------------------|---------|---------------|------------------------------------|
| Profil soumis & vérifié   | Immédiat| 5 €           | Profil complété ≥ 80 %             |
| Entretien RH décroché     | 48 h    | 25 €          | Confirmation entretien             |
| Entretien final passé     | 48 h    | 75 €          | Recruteur confirme sur plateforme  |
| Offre acceptée            | 48 h    | 20 % de la comm. scout | Contrat signé uploadé      |
| Période d’essai validée (J+90) | Auto  | 80 % restant   | Aucune condition                   |

**Total scout (ex.) :** 5 + 25 + 75 + 455 + 1 820 = **2 380 €** pour un recrutement à 65 k€.

### 3.3 Niveaux Scout (multiplicateurs)

| Niveau        | Recrutements réussis | Commission de base | Bonus |
|---------------|----------------------|--------------------|-------|
| Débutant      | 0–2                  | 5 %                | —     |
| Confirmé      | 3–9                  | 7 %                | Accès CVthèque, badge |
| Expert        | 10–24                | 9 %                | Alertes, postes urgents ×2, analytics |
| Pro           | 25+                  | 12 %               | Contrat garanti, API, support dédié |

---

## 4. Règles anti-abus

- **Consentement candidat :** confirmation par email (lien unique, ex. 48 h).
- **Un scout par profil** pour une même offre/bounty (premier soumissionnaire gagnant ; le candidat peut réattribuer).
- **Auto-recommandation interdite** (scout ≠ candidat pour la même référence).
- **Commission annulée** si le candidat quitte avant J+90, fraude, ou candidat déjà connu de l’entreprise.
- **Limites :** ex. max 10 profils soumis/jour, complétude profil ≥ 80 %.

---

## 5. Phases d’implémentation

### Phase 1 — Fondations (implémentée)

- **Schéma :**
  - `TalentReferral` : scout (userId), candidateId, jobOfferId/bountyId, status (submitted → interviewed → offered → hired), montants (micro + commission), paidAt, consentAt.
  - `Bounty` : recruiterId, jobOfferId (optionnel), titre/description, rewardCents, escrowStatus (locked/released/refunded), deadline.
  - `ScoutProfile` (optionnel) : userId, successfulPlacements, level, totalEarnedCents, networkEarnedCents.
- **APIs :**
  - Scout : créer une recommandation (avec token de consentement candidat), lister mes références, dashboard (gains, en attente).
  - Recruteur : créer/lister bounties, lier une offre à un bounty.
  - Candidat : accepter/refuser d’être recommandé (lien email).
- **UI :**
  - Page publique ou dashboard « Devenir scout » / « Talent Broker » (explication + CTA).
  - Dashboard scout : gains du mois, total, références en cours, bounties ouverts.
  - Côté recruteur : section « Bounty » sur une offre (montant, deadline).

### Phase 2 — Paiements & niveaux

- Escrow (Stripe ou virement) pour les bounties.
- Calcul des micro-gains et de la commission à chaque changement de statut.
- Niveaux Scout (débutant → confirmé → expert → pro) et bonus.
- Paiement scout : Stripe Connect ou virement (coordonnées bancaires).

### Phase 3 — Réseau & marketplace

- Réseau à 2 niveaux (scout parrain, % sur les commissions des filleuls).
- Profile marketplace (« je suis chassable », déblocage payant, répartition plateforme / scout / candidat).
- Pools de talents thématiques (scouts experts, abonnement recruteurs).

---

## 6. Stack technique (référence)

- **Referrals :** `scout_id` (User), `candidate_id`, `job_offer_id` ou `bounty_id`, `status`, `commission_amount`, `micro_amount_paid`, `paid_at`, `consent_token`, `consent_at`.
- **Bounties :** `recruiter_id`, `job_offer_id` (optionnel), `title`, `description`, `reward_cents`, `escrow_status`, `deadline`, `filled_at`.
- **Scout stats :** sur `User` ou table dédiée : `successful_placements`, `level` (enum), `total_earned_cents`, `network_earned_cents`.

La transparence des gains et le paiement rapide des micro-récompenses sont la clé de l’adoption.
