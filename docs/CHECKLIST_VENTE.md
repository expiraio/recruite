# Checklist vente — CVthèque

À utiliser avant et pendant les échanges avec un acquéreur potentiel.

---

## Avant le premier contact

- [ ] **One-pager** : ouvrir `docs/one-pager.html`, remplir les métriques et les contacts, imprimer ou « Enregistrer en PDF ».
- [ ] **Métriques** : noter quelque part (tableur ou doc) :
  - Nombre total de candidats inscrits
  - Nombre total de recruteurs / entreprises
  - Nombre d’offres publiées (et actives)
  - Nombre de candidatures
  - MRR / ARR si abonnements payants
  - Nombre de recherches sauvegardées (optionnel)
- [ ] **Démo** : vérifier qu’un environnement (local ou staging) tourne sans erreur ; préparer 2–3 scénarios (candidat : dépôt CV, recherche offres ; recruteur : recherche candidats, offre, baromètre).
- [ ] **Liste d’acquéreurs** : 10–20 noms (groupes RH, éditeurs ATS, fonds, job boards) avec contact si possible.

---

## Data room (dossier à préparer)

Créer un dossier (ou lien partagé) contenant :

- [ ] **Code** : lien repo ou archive (zip) du projet `cvtheque`.
- [ ] **Documentation** :
  - [ ] `README.md` (ou extrait)
  - [ ] `docs/newfeatures.md`
  - [ ] `docs/VALORISATION_ET_VENTE.md`
  - [ ] `docs/one-pager.html` (ou PDF exporté)
- [ ] **Technique** :
  - [ ] Schéma base : export Prisma schema ou ERD (tables principales).
  - [ ] Résumé stack : liste des technos, hébergement, coûts infra estimés.
  - [ ] Dépendances critiques : Ollama, Stripe, PostgreSQL, etc.
- [ ] **Juridique / commercial** (si existant) :
  - [ ] CGU / CGV ou conditions d’utilisation
  - [ ] Modèle de contrat d’abonnement recruteur
  - [ ] Politique de confidentialité / mentions légales
- [ ] **Traction** (optionnel) :
  - [ ] Tableau ou PDF avec métriques (inscriptions, offres, candidatures, MRR) par période.

---

## Avant chaque rendez-vous / appel

- [ ] Relire le one-pager et les chiffres de traction.
- [ ] Vérifier que la démo est accessible et stable.
- [ ] Préparer 3 questions à poser à l’acquéreur (besoins, timing, process).
- [ ] Définir un objectif pour l’échange (présentation, NDA, offre, due diligence).

---

## Après chaque rendez-vous

- [ ] Noter les points importants (qui décide, budget, délais).
- [ ] Mettre à jour la one-pager si de nouveaux chiffres ont été partagés.
- [ ] Envoyer un mail de remerciement avec one-pager en pièce jointe si pertinent.

---

## Due diligence (quand on passe au sérieux)

- [ ] Fournir accès au repo (ou archive) et à la doc listée dans la data room.
- [ ] Répondre aux questions techniques (stack, déploiement, coûts).
- [ ] Préparer une estimation du coût de reproduction (mois/homme) pour justifier la valorisation.
- [ ] Si montant > 2–3 M€ : envisager conseil M&A ou avocat pour la cession (actifs ou parts).

---

## Fichiers utiles dans le projet

| Fichier | Usage |
|--------|--------|
| `docs/one-pager.html` | Ouvrir dans le navigateur → Imprimer / PDF |
| `docs/VALORISATION_ET_VENTE.md` | Argumentaire, actifs, fourchettes de prix |
| `docs/newfeatures.md` | Liste des fonctionnalités et statut |
| `docs/CHECKLIST_VENTE.md` | Cette checklist |
| `README.md` | Roadmap et stack (référence technique) |

---

*À cocher au fur et à mesure. Adapter selon votre process.*
