# Valorisation et vente — Plateforme CVthèque

**Objectif :** Préparer la cession de la plateforme à **1 M€ – 10 M€** (acquisition stratégique ou investisseur).

---

## 1. Pitch en une phrase

**CVthèque** est une plateforme B2B de recrutement tech (candidats + recruteurs) avec CV parsing IA, recherche sémantique, matching scoring, transparence salariale et baromètre des compétences — prête à être intégrée dans un groupe RH ou revendue à un acteur du recrutement.

---

## 2. Actifs livrés (ce qui a de la valeur)

| Actif | Description | Valeur pour l'acquéreur |
|-------|-------------|--------------------------|
| **Code source complet** | Next.js 16, React 19, Prisma, PostgreSQL, Auth (NextAuth), Stripe | Pas de redevance, stack moderne, maintenable |
| **Schéma données** | Modèles Candidat, Recruteur, Entreprise, Offres, Candidatures, Notifications, etc. | Base solide pour scaling et intégrations |
| **Parsing CV (PDF/DOCX)** | Extraction texte + analyse IA (Ollama) → pré-remplissage profil | Différenciation forte vs plateformes sans parsing |
| **Recherche candidats** | Filtres avancés (compétences, expérience, salaire, lieu, disponibilité, workMode), facettes, recherches sauvegardées, alertes email | Niveau “LinkedIn-like” pour un produit niche |
| **Recherche sémantique** | Embeddings (Ollama), similarité cosine, tri par pertinence IA | Argument “IA” pour valorisation |
| **Matching scoring** | Score 0–100, explication (points forts / vigilance / recommandations) | Valeur perçue recruteurs |
| **Offres d’emploi** | Publication, transparence (salaire min/max K€, avantages, télétravail), filtres candidats (salaire, compétences) | Double-sided marketplace crédible |
| **Baromètre compétences** | Agrégation des compétences les plus demandées depuis les offres publiées | Contenu éditorial / SEO / positionnement “observatoire” |
| **Page entreprise** | Logo, bannière, description, onglets, nombre d’offres actives | Marque employeur côté recruteur |
| **Abonnements & facturation** | Stripe, plans (Starter/Pro/Enterprise), essai 14j, factures | Monétisation prête |
| **RGPD / Sécurité** | Consentement, export données, soft delete, audit logs | Conformité et confiance |
| **Documentation** | Roadmap détaillée (README), newfeatures.md, référence LinkedIn | Transfert de connaissance rapide |

---

## 3. Pourquoi 1 M€ – 10 M€ ?

- **1–2 M€** : acquisition “actifs + équipe” si vous avez du trafic, quelques recruteurs payants et une équipe qui reste. Valorisation par actifs (code, base utilisateurs, contrats) + prime de contrôle.
- **3–5 M€** : si la plateforme génère déjà du chiffre d’affaires récurrent (MRR), une base d’entreprises clientes et des métriques (inscriptions, candidatures, recherches). Valorisation multiple du revenu (ex. 3–5× ARR) + actifs.
- **5–10 M€** : si vous démontrez un positionnement “leader niche” (ex. tech/freelance), un pipeline commercial, des partenariats ou une audience (SEO, communauté) et un plan clair de scaling (équipe, marketing, intégrations ATS).

---

## 4. Argumentaire par type d’acheteur

### Groupe RH / cabinet de recrutement
- “Produit prêt à l’emploi pour lancer ou renforcer une offre tech.”
- “Parsing CV et matching IA réduisent le temps de pré-qualification.”
- “Baromètre et transparence salariale renforcent l’image marque employeur.”

### Editeur de logiciel RH / ATS
- “Acquisition de briques : recherche avancée, parsing, matching, marketplace offres.”
- “Intégration possible via API et schéma données déjà structuré.”

### Investisseur / fonds
- “Double-sided marketplace (candidats + recruteurs), monétisation Stripe en place.”
- “Stack moderne, peu de dette technique, roadmap documentée pour scale.”

### Réseau social professionnel / job board
- “Complément produit pour cibler la niche tech, avec outils IA différenciants.”

---

## 5. Ce qu’il faut préparer pour la vente

- [ ] **Données de traction** : nombre d’inscriptions, recruteurs, offres publiées, candidatures, recherches sauvegardées (si possible par mois).
- [ ] **Revenus** : MRR/ARR, nombre de clients payants, panier moyen, rétention.
- [ ] **One-pager** : fichier prêt à l'emploi → **`docs/one-pager.html`** (ouvrir dans le navigateur, remplir les métriques, puis Imprimer / Enregistrer en PDF).
- [ ] **Checklist vente** : **`docs/CHECKLIST_VENTE.md`** (avant contact, data room, avant/après rendez-vous, due diligence).
- [ ] **Démo live** : environnement de démo propre (données de test, pas de bugs visibles).
- [ ] **Data room** : accès repo (ou archive), schéma DB, doc API, contrats types (CGU, abonnements). Voir structure dans `CHECKLIST_VENTE.md`.
- [ ] **Due diligence technique** : résumé stack, hébergement, dépendances critiques, coûts infra.
- [ ] **Évaluation des actifs** : coût de reproduction (mois/homme) pour justifier le prix.

---

## 6. Risques à anticiper

- **Pas ou peu de revenus** : le prix reposera surtout sur la valeur des actifs et du potentiel. Mettre en avant la qualité du code, la roadmap et le temps économisé pour l’acquéreur.
- **Dépendance à Ollama** : préciser que l’IA peut être remplacée (autre modèle ou API) sans refonte majeure.
- **Concentration client** : si un ou deux clients représentent la majorité du CA, préparer un plan de rétention ou de transition.

---

## 7. One-pager (modèle à personnaliser)

Un **fichier HTML imprimable** est fourni : **`docs/one-pager.html`**. Ouvrir dans un navigateur, remplir les métriques et les coordonnées, puis utiliser « Imprimer / Enregistrer en PDF » pour obtenir le one-pager en 1 page.

Version texte (copier-coller si besoin) :

```
CVTHÈQUE — Plateforme recrutement tech B2B

Problème : Recruter des profils tech est long ; les candidats manquent 
de visibilité sur les offres et les fourchettes salariales.

Solution : Marketplace candidats ↔ recruteurs avec :
• Parsing CV (PDF/DOCX) + pré-remplissage profil
• Recherche avancée + recherche sémantique (IA)
• Matching scoring avec explication
• Offres avec transparence salariale (K€)
• Baromètre des compétences demandées
• Abonnements Stripe (Starter / Pro / Enterprise)

Traction : [X candidats, Y recruteurs, Z offres, MRR si applicable]

Stack : Next.js 16, React 19, Prisma, PostgreSQL, NextAuth, Stripe, Ollama (IA).

Demande : Cession à [1–10] M€ selon actifs, traction et conditions.
Contact : [email / site]
```

---

## 8. Structure pitch deck (outline)

Structure suggérée pour une présentation (PowerPoint / Google Slides) :

| Slide | Contenu |
|-------|--------|
| 1 | **Titre** — CVthèque, tagline, contact |
| 2 | **Problème** — Recrutement tech long, manque de transparence (salaire, offres) |
| 3 | **Solution** — Marketplace candidats ↔ recruteurs, IA (parsing, matching), transparence |
| 4 | **Produit** — 3–4 captures d'écran (recherche candidats, offre, baromètre, profil entreprise) |
| 5 | **Business model** — Abonnements recruteurs (Starter / Pro / Enterprise), essai 14j |
| 6 | **Traction** — Métriques (candidats, recruteurs, offres, candidatures, MRR) + courbe si possible |
| 7 | **Marché** — Taille du recrutement tech / RH en France ou Europe |
| 8 | **Concurrence** — Positionnement vs LinkedIn, HelloWork, Free-Work, ATS |
| 9 | **Avantage différenciant** — Parsing CV + matching IA + transparence salariale + baromètre |
| 10 | **Stack & équipe** — Technos, hébergement ; équipe actuelle |
| 11 | **Roadmap** — 6–12 mois (ex. API ATS, CV builder, simulateur TJM) |
| 12 | **Demande** — Montant cession (1–10 M€), contact |

---

## 9. Prochaines étapes recommandées

1. **Chiffrer** : remplir la section “Traction” avec des métriques réelles (même partielles).
2. **One-pager PDF** : générer le PDF depuis `docs/one-pager.html` et le garder à jour.
3. **Checklist** : suivre `docs/CHECKLIST_VENTE.md` (avant contact, data room, avant/après rendez-vous).
4. **Cibler** : lister 10–20 acquéreurs potentiels (groupes RH, éditeurs ATS, fonds sectoriels).
5. **Démo** : préparer un scénario de démo de 15–30 min (candidat + recruteur + baromètre + offres).
6. **Pitch deck** : créer les slides à partir de l'outline section 8 si besoin.
7. **Conseil** : si montant > 2–3 M€, envisager un conseil en M&A ou un avocat pour la vente d'actifs / de parts.

---

*Document créé pour accompagner un objectif de cession à 1 M€ – 10 M€. À mettre à jour avec vos chiffres et votre positionnement réel.*

**Fichiers liés :** `docs/one-pager.html` (one-pager imprimable) · `docs/CHECKLIST_VENTE.md` (checklist vente et data room).
