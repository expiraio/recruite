# Nouvelles fonctionnalités — plateforme recrutement

Synthèse des features inspirées de HelloWork / Free-Work et **statut d'implémentation** dans la cvtheque.

---

## 📋 Statut global

| Statut | Signification |
|--------|----------------|
| ✅ | Implémenté |
| ⬜ | À faire |

---

## 🎯 Features côté Candidat

### Profil & CV
| Statut | Feature |
|--------|--------|
| ✅ | **Dépôt de CV avec parseur automatique** — upload + extraction des données pour pré-remplir le profil |
| ✅ | **Profil visible/invisible** — contrôle de visibilité (active/hidden) dans le profil candidat |
| ✅ | **Lettre de motivation builder** — rédaction ou génération IA d'un message de candidature (choix de l'offre, copier, lien vers postuler) |
| ✅ | **CV généré depuis le profil** — page Mon CV (dashboard) avec rendu imprimable / export PDF (Imprimer → Enregistrer en PDF) |
| ⬜ | CV builder en ligne (création de CV depuis zéro, édition WYSIWYG) |

### Recherche & Alertes
| Statut | Feature |
|--------|--------|
| ✅ | **Alertes email** — recherches enregistrées + cron (nouvelles offres selon critères) |
| ✅ | **Filtres avancés** — lieu, type de contrat, séniorité, mode de travail, **combobox entreprise** (recherche par nom/secteur) |
| ✅ | **Favoris** — sauvegarder des offres (enregistrer / postuler) ; entreprises à suivre partiellement (fiche entreprise) |
| ✅ | **Filtre salaire (K€) et compétences** — recherche d'offres par fourchette salariale et mots-clés compétences |

### Suivi des candidatures
| Statut | Feature |
|--------|--------|
| ✅ | **Suivi étape par étape** — le recruteur définit une étape (vu, présélectionné, entretien, offre, embauché, refusé) ; le candidat voit l'étape dans « Mes candidatures » |
| ✅ | **Historique de candidatures** — liste avec filtre Toutes / Postulées / Enregistrées |

### Outils pratiques (valeur ajoutée)
| Statut | Feature |
|--------|--------|
| ✅ | **Calculateur salaire brut/net** — page dédiée (brut → net, net → brut, estimation indicative) |
| ✅ | **Calculateur de temps de travail** — heures/semaine, congés, RTT, heures travaillées par an |
| ✅ | **Simulateur d'entretien par métier** — questions fréquentes par domaine (Tech, Data, Commercial, Général) + liens quiz et conseils |
| ✅ | **Simulateur TJM / portage salarial** — TJM × jours facturés → net mensuel (portage / freelance) |
| ✅ | **Test soft skills** — quiz 6 questions (travail d'équipe, communication, adaptabilité, stress), résultat par dimension, option « Ajouter le résumé à mon profil » (bio) |

---

## 🏢 Features côté Recruteur

| Statut | Feature |
|--------|--------|
| ✅ | **CVthèque** — recherche par compétences, disponibilité, localisation, salaire, etc. |
| ✅ | **Badge « Super recruteur »** / entreprises très actives (nb offres) — badge sur dashboard recruteur (≥5 offres publiées) et « Entreprise active » (≥3 offres) sur fiches et listes |
| ✅ | **Nombre d'offres actives par entreprise** — affiché dans le combobox entreprise (Offres d'emploi) et sur les fiches entreprise |
| ✅ | **Page entreprise** — bannière, logo, description, infos générales, onglets (Accueil, À propos, Offres), colonne latérale ; recruteur : édition par modales + changer logo/bannière |

---

## 🌐 Features Communauté

| Statut | Feature |
|--------|--------|
| ⬜ | **Forum** thématique (fiscal, juridique, tech, carrière…) |
| ✅ | **Blog / Conseils** — hub `/conseils` (CV, entretien, tendances recrutement 2025, négociation salaire) + liens quiz |
| ✅ | **Baromètre** des compétences les plus recherchées (depuis les offres publiées, page dédiée + bloc dashboard) |
| ✅ | **Annuaire recruteurs / entreprises** — liste des entreprises qui recrutent (offres actives), accessible depuis le dashboard candidat |

---

## 💡 Features différenciantes

| Statut | Feature |
|--------|--------|
| ✅ | **Transparence des offres** — salaire (min/max K€), avantages, télétravail dans la fiche poste et les cartes offres |
| ⬜ | Outil de facturation / gestion freelance intégré |
| ✅ | **Tests de soft skills** — quiz + résumé ajoutable au profil candidat (bio) |
| ✅ | **Deals exclusifs membres** — page Deals avec offres partenaires (réductions formation, outils, coaching) pour candidats et recruteurs |
| ⬜ | App mobile + notifications push |

---

## 📊 Priorisation (rappel)

| Priorité | Feature |
|----------|--------|
| 🔴 Must-have | Alertes email ✅, suivi candidatures ✅, dépôt CV + parseur ✅, filtres avancés ✅ |
| 🟠 High value | Page entreprise transparente ✅, baromètre compétences ✅, forum ⬜ |
| 🟡 Différenciant | Simulateurs (salaire ✅, temps de travail ✅, TJM ✅, entretien ✅), CV généré ✅, deals partenaires ✅, test soft skills ✅ |
| 🟢 Long terme | Outil gestion freelance ⬜, app mobile ⬜ |

---

*Dernière mise à jour : test soft skills, hub Blog & Conseils, CV généré (impression/PDF), contact recruteur (révélation avec crédits + persistance déjà révélé).*
