# Roadmap — Idées innovantes

Ce document décrit les fonctionnalités en roadmap, présentées sur la page publique [/fonctionnalites](/fonctionnalites) (section « Roadmap — innovations à venir »).

---

## 1. Salary Truth — Transparence salariale forcée par la communauté

**Problème** : Les offres affichent encore « salaire selon profil ». Les candidats perdent du temps en entretiens pour découvrir un budget 20 % sous leurs attentes. Glassdoor : données rares, non vérifiées, pas liées aux offres en temps réel.

**Solution** :
- Chaque offre publiée doit afficher une **fourchette salariale**. Si le recruteur refuse, l’offre est publiée avec un **badge rouge « Salaire non communiqué »** très visible.
- **Carte de chaleur salariale** interactive construite par les contributions anonymes des membres (ex. Data Engineer Paris : Junior 42–52 k€, Senior 65–85 k€, Lead 90–120 k€).
- Sur chaque offre : indicateur **« X % sous le marché »** pour ce profil et cette ville.

**Implémentation** :
- [x] Schéma : `JobOffer` a déjà `salaryMin` / `salaryMax`. Inférence : pas de fourchette ⇒ « Salaire non communiqué ».
- [ ] Badge « Salaire non communiqué » sur les cartes offres et sur la page détail offre (candidat).
- [ ] Modèle `SalaryContribution` (anonyme : titre de poste, ville, séniorité, min, max, vérifié ?) + API agrégation.
- [ ] Page ou section publique « Carte salariale » (heatmap par métier / ville / séniorité).
- [ ] Indicateur « X % sous le marché » sur la fiche offre (nécessite benchmark par titre/ville/séniorité).

**Monétisation** : Accès payant au benchmark salarial détaillé pour les entreprises (concurrents directs).

---

## 2. Blind First — Candidature 100 % anonyme jusqu’au premier entretien

**Problème** : Biais de recrutement (prénom, photo, école, âge) éliminent des candidats excellents dès la lecture du CV.

**Solution** :
- En un clic à la candidature, le candidat active le **mode Blind**. Le recruteur ne voit qu’une **fiche compétences anonymisée** (années d’expérience, stack, missions similaires, prétention salariale). Nom, photo, école ne sont révélés qu’**après** que le recruteur a exprimé son intérêt.
- **Score d’équité** public par entreprise : % de candidatures où le recruteur a révélé l’identité seulement après avoir cliqué « Je suis intéressé ». Entreprises avec bon score mises en avant.

**Implémentation** :
- [ ] Schéma : `JobApplication.blindMode` (boolean), `JobApplication.identityRevealedAt` (DateTime?), `interestExpressedAt` (DateTime?) pour le score d’équité.
- [ ] Candidat : case à cocher « Postuler en mode anonyme » dans le flux de candidature.
- [ ] Recruteur : vue liste candidatures / fiche candidat : si `blindMode` et pas encore révélé → afficher fiche anonyme (compétences, expérience, dispo, prétention) + bouton « Révéler l’identité » (déclenche `identityRevealedAt`). Après révélation : profil complet.
- [ ] Règles : « Exprimer son intérêt » = passer en shortlist / entretien avant révélation. Calcul score d’équité par entreprise (companyId).
- [ ] Affichage du score d’équité sur la page entreprise / résultats recherche (optionnel).

---

## 3. Pre-Hire Project — Remplacer le CV par une mini-mission payée

**Problème** : Le CV ne prédit pas la performance. Les tests techniques gratuits sont mal vécus par les séniors.

**Solution** :
- Pour les postes éligibles, le recruteur publie une **mini-mission de 2–4 h** avec **rémunération fixe (50–150 €)**. Les candidats candidatent en réalisant la mission sur la plateforme (environnement type CodeSandbox pour le dev, canvas pour produit/design). Rémunération versée même si non retenu.
- Le recruteur voit les rendus côte à côte, avec annotations IA sur les points notables.

**Implémentation** :
- [ ] Schéma : `PreHireMission` (jobOfferId, titre, description, type code|design, estimatedHours, rewardCents, deadline, statut), `PreHireSubmission` (missionId, candidateId, contenu, statut, paidAt, feedback recruteur).
- [ ] UI recruteur : ajout d’une mission à une offre (formulaire + éventuellement éditeur de code partagé).
- [ ] UI candidat : « Commencer la mission » → environnement de code ou canvas embarqué, soumission.
- [ ] Paiement : versement des 50–150 € (Stripe Connect ou virement) ; plateforme prélève 15 %.
- [ ] Vue recruteur : comparaison des rendus + résumé IA (à définir).

---

## 4. Career GPS — Le GPS de carrière qui prédit ton prochain move

**Problème** : Les candidats ne savent pas ce qui est réaliste maintenant vs dans 2 ans. Aucune plateforme ne dit « tu n’es pas prêt pour ce poste mais tu peux l’être dans 8 mois si tu fais X ».

**Solution** :
- Carte de navigation personnalisée : **Accessible maintenant** / **Dans 12–18 mois** (compétences manquantes, formations) / **Dans 3–4 ans**. Pour chaque destination : compétences manquantes, formations recommandées, entreprises qui recrutent, profils ayant fait cette transition (anonymisés).
- Mode **Reconversion** : « Je veux passer de Dev à Product Manager » → plan de transition sur 18 mois basé sur des parcours réels.

**Implémentation** :
- [ ] Données : exploiter les trajectoires (Experience + titre actuel) des profils pour construire des « chemins » typiques (titre A → titre B, délai médian).
- [ ] API : recommandations « prochain move » à partir du profil candidat (titre, compétences, séniorité).
- [ ] UI candidat : section « Career GPS » avec cartographie (accessible / 12–18 mois / 3–4 ans) et mode reconversion.
- [ ] Intégration formations (liens externes ou partenaires) et offres ouvertes pour ces rôles.

---

## 5. Team Preview — Rencontre l’équipe avant de postuler

**Problème** : On quitte un manager, pas une entreprise. On ne connaît l’équipe qu’après avoir accepté l’offre.

**Solution** :
- Chaque offre peut inclure une **page équipe** : futur manager, futurs collègues, courte fiche (style de travail, ce qu’ils aiment). Ancienneté moyenne, dernier départ, mode de travail (bureau / remote).
- **Notes anonymes** des anciens collaborateurs sur leur manager (opt-in) → Glassdoor au niveau du manager.

**Implémentation** :
- [ ] Schéma : `TeamMember` (jobOfferId, nom, rôle, bio, photoUrl, ordre, estManager?), `ManagerReview` (teamMemberId ou lien manager, note, commentaire, anonyme, createdAt).
- [ ] UI recruteur : édition de l’équipe pour une offre (ajout de membres, texte, photo).
- [ ] UI publique / candidat : bloc « L’équipe qui recrute » sur la fiche offre avec fiches membres + indicateurs (ancienneté, dernier départ, mode).
- [ ] Collecte des avis manager : formulaire opt-in pour anciens collaborateurs (lien envoyé après départ ? ou via plateforme).

---

## Synthèse

| Idée           | Statut   | Priorité suggérée |
|----------------|----------|-------------------|
| Salary Truth   | En cours | Haute (badge + heatmap) |
| Blind First    | En cours | Haute (schema + apply + vue recruteur) |
| Pre-Hire       | Doc      | Moyenne (schema + MVP missions) |
| Career GPS     | Doc      | Moyenne (données + API) |
| Team Preview   | Doc      | Moyenne (schema + bloc équipe) |

Les pages publiques (dont `/fonctionnalites`) mentionnent déjà ces cinq idées pour la visibilité et le positionnement produit.
