# CV templating — Next steps

Based on `docs/features/gen/template`, `gen/color`, and CDC templating.  
Current scope: create CV from profile, list, view, rename, print/PDF, template-specific themes and layouts.

---

## Done

- **Models**: CvTemplate, CvDocument, CvVersion (snapshot on PATCH sections/customizations).
- **API**: GET/POST `/api/candidates/cvs`, GET/PATCH/DELETE `/api/candidates/cvs/[id]`, GET `/api/candidates/cv-templates`. Free tier: max 5 CVs. Create from profile or duplicate (sourceCvId).
- **Mes CV** (`/dashboard/cvs`): list, create (template picker), duplicate, delete. Template previews aligned with color doc palettes.
- **CV view** (`/dashboard/cvs/[id]`): single- or two-column by template, template themes (ink/paper/rule/accent), Langues section, editable name, print/PDF, document title.
- **Mon CV généré** (`/dashboard/cv`): view from profile, print, IA résumé, link to Mes CV.
- **Palettes**: Applied `docs/features/gen/color` (Professional Blue, Forest Green, Gold & Charcoal, Pure Monochrome, Traditional).
- **Éditer le résumé** : bouton « Modifier le résumé » sur la page CV → textarea + Enregistrer / Annuler → PATCH `sections.summary` → crée une CvVersion.
- **Export PDF avec nom de fichier** : titre de page temporaire pour suggérer un nom à l’enregistrement (ex. `CV_Marie_Dupont.pdf`), hint affiché sous le bouton Imprimer / PDF.

---

- **Historique des versions** : GET `/api/candidates/cvs/[id]/versions`, bouton Historique, dialogue avec liste et Restaurer.
- **Ajouter un résumé** : section Résumé avec bouton quand le CV n'a pas encore de résumé (masqué à l'impression).
- **Toast** : « Résumé enregistré » et « Version restaurée » (sonner).
- **Titre document pour PDF** : au clic Imprimer / PDF, `document.title` = `CV_[nom].pdf` puis restauré (afterprint + timeout).
- **Polices par template** : Google Fonts par slug, chargement dynamique et application sur la carte CV.
- **Tests** : tests unitaires `buildCvSectionsFromProfile` dans `src/lib/cv-sections.test.ts` (identity, summary, experiences, education, skills, certifications, projects, languages, empty profile).
- **Historique** : API versions limitée aux 30 dernières (take 30).
- **Raccourci impression** : Ctrl+P / Cmd+P sur la page CV déclenche la même action qu'« Imprimer / PDF » (titre document + print + restauration).
- **Toast erreur** : en cas d'échec de l'enregistrement du résumé ou de la restauration d'une version, affichage de `toast.error` (sonner).
- **Mon CV généré** : même logique d'impression que la page CV document (titre `CV_Prenom_Nom.pdf` + restauration) et raccourci Ctrl+P / Cmd+P.
- **Page CV document** : indication du raccourci impression sous le hint PDF (« Raccourci : Ctrl+P (Cmd+P sur Mac). ») ; dialogue Historique : description « 30 dernières versions » et texte « Affichage des 30 dernières versions » lorsque la liste est affichée.
- **Photo sur Mon CV généré** : zone photo toujours affichée ; si pas de photo, placeholder cliquable « Ajouter une photo » (lien vers Mon profil), masqué à l'impression. Bouton « Ajouter ma photo » dans la barre d'actions quand aucune photo. Sous-titre avec lien « Mes CV » et hint raccourci impression.
- **UX / UI / contenu** : Mes CV — copie (« Jusqu'à 5 CV »), **compteur X/5** et bouton Créer désactivé à la limite, duplicate bloqué à 5 avec toast, empty state explicite, aria-labels (Dupliquer/Supprimer, Réessayer, lien footer), modal modèle (« modifier le résumé et le contenu »), **confirmation suppression par dialogue** (Supprimer ce CV ? + Annuler / Supprimer, irréversible). **Mon CV** — distinction 404 vs erreur chargement. Page CV document — breadcrumb aria-current="page", bouton Imprimer aria-label.
- **Éditer une expérience** : sur la page CV document (single et two-column), bouton « Modifier » par expérience → formulaire (poste, entreprise, lieu, dates, en poste, description, réalisations une par ligne, technologies en virgules) → Enregistrer / Annuler → PATCH `sections.experiences` ; toasts succès/erreur ; formulaire masqué à l'impression.
- **Éditer une formation** : sur la page CV document (single et two-column), bouton « Modifier » par formation → formulaire (établissement, diplôme, domaine, dates, en cours, description) → Enregistrer / Annuler → PATCH `sections.education` ; toasts succès/erreur ; formulaire masqué à l'impression.
- **Éditer l'identité** : sur la page CV document (single et two-column), bouton « Modifier l'identité » → formulaire (prénom, nom, titre, années d'expérience, téléphone, lieu, LinkedIn, GitHub, portfolio) → Enregistrer / Annuler → PATCH `sections.identity` ; toasts succès/erreur ; formulaire masqué à l'impression.
- **Export PDF côté serveur (Option C)** : GET `/api/candidates/cvs/[id]/pdf` génère un PDF avec @react-pdf/renderer et le renvoie avec `Content-Disposition: attachment; filename="CV_[nom].pdf"`. Bouton « Télécharger en PDF » sur la page CV document (fetch + téléchargement avec nom de fichier) ; toasts succès/erreur.

- **Éditeur complet (onglets) v1** : page `/dashboard/cvs/[id]/edit` avec onglets Identité, Expériences, Formation, Compétences, Résumé, **Autres** (certifications, projets, langues en lecture seule + lien Mon profil) ; formulaires complets ; aperçu live à droite (inclut certifications, projets, langues) ; bouton **Voir le CV** + Enregistrer ; réordonnancement expériences/formation (Monter/Descendre).

- **Changer de modèle** : PATCH templateId ; bouton et dialogue sur la page CV document.
- **Dupliquer ce CV** : bouton sur la page CV document → POST sourceCvId → redirection vers le nouveau CV ; toast si limite 5.
- **Raccourci Éditer** : touche E sur la page CV document ouvre l'éditeur (sauf si focus dans un champ) ; hint sous les boutons.
- **Fonctionnalités IA (Ollama)** : **Mon CV** — génération de résumé suggéré par l'IA, bouton « Appliquer au CV » pour enregistrer dans le profil ; **Page CV document** — bouton « Améliorer avec l'IA » à côté de « Modifier le résumé » et dans la section « Ajouter un résumé » (contexte construit à partir des sections du CV, résumé mis en brouillon puis mode édition) ; **Éditeur CV (onglet Résumé)** — bouton « Générer avec l'IA » qui remplit le résumé à partir du contexte (identité, expériences, formation, compétences). API : POST `/api/candidates/content/generate` avec `{ type: "summary", text?: string }`.

| # | Feature | Effort | Description |
|---|---------|--------|-------------|
| 1 | ~~Éditer le résumé~~ | Faible | ✅ Fait. |
| 2 | ~~Historique des versions~~ | Moyen | ✅ Fait. |
| 3 | ~~Éditeur complet (onglets)~~ | Élevé | Fait : Identité, Résumé, Expériences, Formation, Compétences, Autres ; aperçu live, réordonnancement, années par compétence. |
| 4 | ~~Export PDF avec nom de fichier~~ | Faible | Fait (titre page, endpoint PDF, accent template). |
| 5 | ~~Polices par template~~ | Moyen | ✅ Fait (Google Fonts par slug, appliqué à la carte CV). |
| 6 | ~~Tests~~ | Moyen | ✅ Fait : tests unitaires `buildCvSectionsFromProfile` (cv-sections.test.ts). |

**Recommandation court terme :** Toutes les entrées du tableau sont livrées. Poursuites optionnelles : tests E2E, **glisser-déposer** pour réordonner expériences et formations (livré), ou autre au choix.

### Améliorations récentes
- **Vue CV (single-column)** : bouton « Améliorer avec l'IA » à côté de « Modifier le résumé » lorsque le résumé existe.
- **Mes CV (empty state)** : lien « Voir Mon CV généré » à côté du bouton Créer pour découvrir l’aperçu depuis le profil.
- **Éditeur** : hint sous Enregistrer (création de version, Historique sur la page CV) ; onglet Autres : conseil Freelance / Portage salarial dans le profil.
- **Amélioration globale** : hint page CV (ajouter expérience/formation via éditeur, touche E) ; astuce Mes CV (touche E pour éditer) ; Outils : fil d’Ariane avec aria-current ; tableau de bord candidat : lien TJM/Outils dans Espace candidat ; Bounties : empty state avec tokens design ; éditeur : chargement annoncé aux lecteurs d’écran (sr-only).
- **Vue CV (empty states)** : sections Expériences et Formation affichent un empty state (texte + CTA « Ouvrir l'éditeur pour ajouter ») lorsqu'il n'y a aucune donnée, en vue single-column et two-column ; masqués à l'impression.
- **Éditeur (empty states)** : onglets Expériences et Formation affichent un encadré vide (icône, texte, bouton Ajouter) lorsqu'il n'y a aucune expérience ou formation.
- **Tests E2E (Playwright)** : configuration Playwright (`playwright.config.ts`), test smoke page Connexion (`e2e/login.spec.ts`), test Mes CV après login (`e2e/cvs.spec.ts`, optionnel avec `PLAYWRIGHT_TEST_EMAIL` / `PLAYWRIGHT_TEST_PASSWORD`) : chargement Mes CV, parcours « ouvrir un CV → ouvrir l’éditeur » si au moins un CV existe, **création d’un CV** (bouton Créer → modal « Choisir un modèle » → sélection du premier modèle → redirection vers la page du nouveau CV) si sous la limite de 5, **enregistrement dans l’éditeur** (ouvrir un CV → éditeur → Enregistrer → toast « Modifications enregistrées »), **téléchargement PDF** (page vue CV → bouton « Télécharger en PDF » → fichier .pdf reçu, taille > 0), **suppression d’un CV** (Mes CV → bouton Supprimer ce CV → dialogue de confirmation → Supprimer → toast « CV supprimé. », liste mise à jour). Commandes : `npm run test:e2e`, `npm run test:e2e:ui`. Première fois : `npx playwright install`.

---

### Prochaine étape recommandée

**Option A — Éditeur complet (onglets)** ✅ Livré (formulaires add/edit/delete Expériences et Formation dans l’éditeur, empty states dans les onglets).
**Option B — Éditer une section à la fois** ✅ Complété (Expériences, Formation, Identité).
**Option C — Export PDF côté serveur** ✅ Fait.
**Empty states Expériences/Formation sur la page CV** ✅ Fait (CTA vers l’éditeur, masqués à l’impression).

Tests E2E Playwright en place (login, Mes CV, vue → éditeur, création CV, enregistrement éditeur, téléchargement PDF, suppression CV). Parcours CV couverts en E2E. Poursuites optionnelles : autre feature ou autre doc.

*Dernière mise à jour : E2E suppression d’un CV (confirmation + toast + liste).*
