# Référence LinkedIn – Adaptation CVthèque {#reference-linkedin-cvtheque}

Ce document adapte les fonctionnalités LinkedIn (recherche et recrutement) au contexte **CVthèque Tech/IT** : statut actuel (✅ existant, 🔄 prévu, ➖ non prioritaire).

---

## 🎯 1. Recherche & Filtres Avancés

### Filtres principaux

| LinkedIn | CVthèque | Statut |
|----------|---------|--------|
| Mots-clés (titres, compétences, entreprises) | Mots-clés + compétences requises/optionnelles/exclues + entreprises | ✅ Existant |
| Localisation (ville, rayon, plusieurs) | Ville / pays | ✅ Existant ; 🔄 Rayon (km) et multi-localisation prévus |
| "Open to work in [location]" | Disponibilité / préférence travail | ✅ Existant (availability, workMode) |

### Niveau d'expérience

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Internship, Entry, Associate, Mid-Senior, Director, Executive | Années d'expérience (min / max) | ✅ Existant |
| Niveau séniorité explicite | Peut être dérivé des années ou ajouté | 🔄 Prévu (champ séniorité) |

### Filtres professionnels

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Entreprises actuelles/passées | Entreprises (companyNames) | ✅ Existant |
| Écoles, diplômes, domaine d'études | Niveau formation (educationLevels) | ✅ Existant |
| Années d'expérience | experienceMin / experienceMax | ✅ Existant |
| Secteur, taille entreprise, fonction | — | ➖ Optionnel (secteur Tech/IT par défaut) |
| Certifications | certificationNames | ✅ Existant |

### Filtres avancés type Recruiter

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Job titles (current, past) | Mots-clés + poste actuel (currentTitle) | ✅ Existant |
| Seniority level | — | 🔄 Prévu |
| Years at current company / in position | — | 🔄 Prévu (données expériences) |
| Profile language | Langues (languageIds) | ✅ Existant |
| Certifications, Publications, Patents, Honors | Certifications + projets | ✅ Partiel ; publications/brevets ➖ optionnel |

---

## 💼 2. Signaux d'intérêt

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Open to Work (badge, types d'opportunités, localisations, remote/hybrid) | availability, workMode | ✅ Existant |
| Dernière activité, mise à jour profil | lastUpdated, profil mis à jour | ✅ Existant (tri lastUpdated) |
| Changement de poste récent | — | 🔄 Prévu (dernière expérience) |

---

## 📊 3. Fonctionnalités type Recruiter

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Recherche booléenne (OR/AND/NOT) | skills + skillsOptional + skillsExcluded | ✅ Existant (équivalent sémantique) |
| Pipelines, projets, tags, notes | Favoris + recherches sauvegardées | ✅ Favoris et saved searches ; 🔄 Tags/notes prévus |
| InMail / messages directs | — | ➖ Hors scope MVP (email candidat disponible) |

---

## 🤖 4. IA & Suggestions

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Recommended matches (description poste, profils similaires) | matchScore, semantic sort, explication | ✅ Existant (tri sémantique + score) |
| Talent Insights (marché, salaires, dispo talents) | — | 🔄 Prévu (analytics / rapports) |
| Compétences similaires, titres alternatifs | Suggestions compétences (suggest API) | ✅ Existant pour compétences |

---

## 📧 5. Outreach & Communication

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| InMail, templates, analytics | — | ➖ Non prioritaire |
| Connection requests, email finder | Export / contact candidat | 🔄 Prévu (fiche candidat + contact) |

---

## 📈 6. Analytics & Reporting

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Pipeline (candidats par étape, conversion, time to fill) | — | 🔄 Prévu (dashboard recruteur) |
| Performance recherche (requêtes, filtres, CTR) | — | 🔄 Prévu |
| Talent pool (skills, géo, expérience) | Facettes (skills, locations, experience) | ✅ Existant (facets) |

---

## 🔔 7. Alertes & Notifications

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Nouveaux profils matchant critères | Recherches sauvegardées + alerte (alertEnabled, alertFrequency) | ✅ Modèle présent ; 🔄 Jobs/notifications à brancher |
| Candidats "Open to Work", mise à jour profils | — | 🔄 Prévu |

---

## 🎓 8. Éducation & Certifications

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Écoles, type de diplôme, domaine, année | educationLevels, formations (API profil) | ✅ Existant |
| Certifications, organisme, date | certificationNames, certifications (profil) | ✅ Existant |

---

## 🌍 9. Filtres géographiques

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Plusieurs localisations (OR), rayon (km), exclure | location (texte) | ✅ Existant ; 🔄 Rayon + multi-localisation prévus |
| Remote, willing to relocate | workMode, availability | ✅ Existant |

---

## 💡 10. Compétences & niveaux

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Skills requis / optionnels, niveau (beginner–expert) | skills, skillsOptional, skillsExcluded ; niveau en profil | ✅ Existant (profil : proficiencyLevel) |
| Endorsements, nombre, qui a endorsé | — | ➖ Non prioritaire |

---

## 🏆 11. Accomplissements

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Projets, langues, bénévolat | Projets, langues (profil) | ✅ Existant |
| Publications, brevets, récompenses | — | ➖ Optionnel (champs libres possibles plus tard) |

---

## 📱 12. Par type d’abonnement

Adaptation CVthèque (plans) :

- **Gratuit / Candidat** : profil, visibilité, dépôt CV. ✅ Existant.
- **Recruteur (base)** : recherche, filtres, favoris, recherches sauvegardées. ✅ Existant.
- **Recruteur (avancé)** : alertes, analytics, export, limites levées. 🔄 Prévu (voir roadmap phases 2–4).

---

## 🔧 13. Intégrations & outils

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| ATS, export, sync | Export candidats, API | 🔄 Prévu (Phase 3) |
| Extensions navigateur | — | ➖ Optionnel |

---

## 🎯 14. Bonnes pratiques recherche

- **Booléen** : en CVthèque utiliser **Compétences requises** (ET), **Compétences optionnelles** (OU), **Compétences exclues** (NON). ✅ Existant.
- **Mots-clés** : titre de poste, entreprise, résumé. ✅ Existant (keywords + champs profil).
- **Tri** : pertinence, expérience, dernière mise à jour, score de match, sémantique. ✅ Existant.

---

## 📊 15. Données extraites des profils (CVthèque)

Déjà disponibles pour la recherche / affichage :

- **Contact** : email (si autorisé), pas de téléphone public par défaut.
- **Expérience** : poste, entreprise, dates, description, poste actuel.
- **Formation** : établissement, diplôme, dates.
- **Compétences** : liste + niveau (proficiency).
- **Langues** : niveau.
- **Certifications** : nom, organisme, URL, document.
- **Projets** : nom, description, technologies, URLs.
- **Résumé** : professionalSummary.
- **Localisation** : location.
- **Score** : matchScore, matchExplanation, profileCompleteness.

---

## 🚀 16. Évolutions récentes (IA & mobile)

| LinkedIn | CVthèque | Statut |
|----------|----------|--------|
| Matching IA, suggestions intelligentes | Tri sémantique, matchScore, explication | ✅ Existant |
| Talent insights, analytics prédictifs | — | 🔄 Prévu (phases 2–4) |
| Mobile, notifications, actions rapides | App responsive ; notifications | ✅ Responsive ; 🔄 Notifications prévues |

---

**Légende :**  
✅ **Existant** = déjà implémenté (recherche, profil, favoris, saved searches, facets, etc.).  
🔄 **Prévu** = prévu dans la roadmap (phases 1–4).  
➖ **Non prioritaire / hors scope** = non prévu ou optionnel.

Ce document sert de grille de référence pour aligner les évolutions produit sur les usages LinkedIn tout en restant focalisé sur la CVthèque Tech/IT (B2B, parsing, scoring IA).
