# Analyse du projet et recommandations de fonctionnalités

Analyse de la **CVthèque** (plateforme recrutement candidats / recruteurs) et propositions de features à ajouter, basées sur `newfeatures.md`, le README et le code existant.

---

## 1. Ce qui est déjà en place

| Domaine | Fonctionnalités implémentées |
|--------|------------------------------|
| **Auth** | Inscription candidat/recruteur, login, OAuth GitHub/LinkedIn, vérification email, forgot/reset password, 2FA (speakeasy) |
| **Candidat** | Profil complet, dépôt CV + parsing IA, CV généré (PDF), favoris offres, candidatures, alertes recherche, outils (salaire, TJM, temps de travail, entretien, soft skills), baromètre compétences, deals, blog/conseils, statistiques (vues profil, export CSV), assistant chat IA, génération lettre de motivation, préparation entretien |
| **Recruteur** | Recherche candidats (filtres, facettes, sémantique, matching score), recherches sauvegardées + alertes cron, favoris + pipeline + notes, révélation contact (crédits Stripe), page entreprise, offres d’emploi (CRUD, publication), candidatures par offre, messagerie (connexions), assistant chat + recherche en langage naturel, génération message IA |
| **Commun** | Annuaire entreprises, page entreprise publique, paramètres compte, export données RGPD, consentement RGPD, abonnements Stripe (plans, facturation) |
| **Admin** | Dashboard admin, utilisateurs, remboursements, activité, analytics (overview, funnel, top skills, time-to-contact, salary insights, report) |

---

## 2. Features déjà prévues mais non implémentées (newfeatures.md)

| Feature | Priorité suggérée | Effort |
|--------|-------------------|--------|
| **CV builder en ligne** (création/édition CV depuis zéro, WYSIWYG) | Moyenne | Élevé |
| **Forum** thématique (fiscal, juridique, tech, carrière) | Haute (valeur communauté) | Élevé |
| **Outil facturation / gestion freelance** intégré | Long terme | Élevé |
| **App mobile + notifications push** | Long terme | Très élevé |

---

## 3. Recommandations : features à fort impact (à ajouter en priorité)

### 3.1 Candidat

- **Objectifs de vues profil**  
  L’API `preferences` expose déjà `profile_views_week` / `profile_views_month`. Ajouter dans **Paramètres** ou **Statistiques** une section « Objectifs » (ex. « Je vise X vues ce mois ») et l’afficher sur le dashboard ou la page Statistiques (comparaison objectif vs réel).

- **Rappel : offres non postulées**  
  Pour les offres **enregistrées** mais pas encore **postulées**, envoyer un rappel (email ou notification in-app) après N jours (« Vous aviez enregistré l’offre X, souhaitez-vous postuler ? »). Option désactivable dans les préférences.

- **Score de compatibilité offre / profil**  
  Sur la fiche offre (candidat) et dans la liste des offres, afficher un **score de match** (et éventuellement 2–3 points forts / points d’attention) basé sur compétences, lieu, séniorité, salaire (données déjà disponibles). Réutiliser la logique du matching recruteur ou une version simplifiée.

- **Suggestions « Offres similaires »**  
  Sur la page d’une offre, afficher 3–4 offres similaires (même entreprise, même type de poste ou mêmes `skillsKeywords`). Augmente le temps passé et les candidatures.

### 3.2 Recruteur

- **Rappel : candidats favoris sans action**  
  Pour les favoris sans étape pipeline ou sans note depuis X jours, notification ou email (« Vous avez mis Y en favori il y a Z jours, souhaitez-vous les contacter ? »). Option dans paramètres recruteur.

- **Export liste candidats (recherche ou favoris)**  
  Bouton « Exporter en CSV » sur la page Recherche (résultats actuels) et sur Favoris (liste des favoris avec colonnes personnalisables). Partiellement présent (export CSV recherche) ; étendre à Favoris et colonnes choisies.

- **Indicateur « Nouveaux candidats » sur une recherche sauvegardée**  
  Sur le dashboard ou la page Recherche, afficher pour chaque recherche sauvegardée un badge « N nouveaux » depuis la dernière visite (ou depuis le dernier envoi d’alerte). Données déjà disponibles via cron d’alertes.

### 3.3 Commun / Plateforme

- **Notifications in-app unifiées**  
  Une cloche dans le header avec liste des dernières notifications (nouvelles candidatures, vues profil, messages, alertes recherche, etc.) et marquage « lu ». Le flux existe (notifications, `notification-bus`, stream) ; il s’agit surtout d’un composant header + page ou drawer.

- **Page Statistiques (Analytics) : cohérence UX**  
  Aligner la page avec le reste du dashboard (titre `text-2xl`/`sm:text-3xl`, sous-titre, `animate-fade-in`, cartes `rounded-2xl` / `card-lift`) pour cohérence avec Recherche candidats, Mon profil, etc.

- **Préférences de notifications**  
  Page ou section Paramètres : choisir les canaux (email, in-app) et les types (alertes recherche, nouvelles candidatures, vues profil, messages). Les événements existent ; il manque la couche préférences + filtrage à l’envoi.

---

## 4. Recommandations : améliorations rapides (quick wins)

- **Liens « Retour » et breadcrumbs**  
  Sur les pages secondaires (offre, candidat, entreprise, outil), ajouter systématiquement un lien « Retour » ou un fil d’Ariane (comme sur Mon CV / Nouvelle offre) pour améliorer la navigation.

- **Messages vides explicites**  
  Pour chaque liste (favoris, candidatures, offres, recherches sauvegardées, messages), avoir un état vide avec illustration courte + CTA (ex. « Ajoutez votre première offre », « Lancez une recherche »).

- **Confirmation avant actions destructives**  
  Vérifier que supprimer une offre, retirer un favori, supprimer une recherche sauvegardée, etc., demande une confirmation (modal ou `confirm()`).

- **SEO / partage**  
  Pour les offres d’emploi et les profils publics, renforcer les meta (title, description, og:image) à partir des données existantes pour partage et référencement.

---

## 5. Idées à considérer (moyen terme)

- **API publique (read-only)**  
  Endpoints documentés (OpenAPI) pour lire offres, entreprises, baromètre — pour partenaires ou intégrations ATS.

- **Intégration calendrier**  
  « Planifier un entretien » depuis la fiche candidat ou l’offre : lien vers Calendly / Google Calendar ou création d’un créneau avec envoi d’email.

- **Templates d’emails recruteur**  
  Modèles de messages (prise de contact, relance, refus) personnalisables par le recruteur, en plus de la génération IA actuelle.

- **Forum ou Q&A**  
  Espace communautaire (forum ou questions/réponses) par thème (tech, carrière, juridique) comme indiqué dans newfeatures.md — à prioriser si la communauté grandit.

---

## 6. Synthèse des priorités proposées

| Priorité | Exemples d’actions |
|----------|--------------------|
| **P1 – Rapide, fort impact** | Objectifs vues profil (candidat), rappel offres enregistrées non postulées, score match offre/profil, notifications in-app (cloche + liste), polish page Statistiques |
| **P2 – Valeur métier** | Offres similaires, rappel favoris sans action (recruteur), export favoris CSV, badge « N nouveaux » sur recherches sauvegardées, préférences de notifications |
| **P3 – Confort** | Breadcrumbs / retours, états vides, confirmations suppression, meta SEO offres/profils publics |
| **P4 – Long terme** | CV builder, forum, outil freelance, app mobile (cf. newfeatures.md) |

---

*Document généré à partir de l’analyse du dépôt (docs, README, code). À mettre à jour au fil des implémentations.*
