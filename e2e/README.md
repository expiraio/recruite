# E2E tests (Playwright)

Lancer les tests :

```bash
# Une fois : installer les navigateurs Playwright
npx playwright install

# Puis lancer les tests (démarre le serveur dev si besoin)
npm run test:e2e
```

**Comptes de test (seed minimal)**  
Pour n’avoir que les deux comptes de démo :

```bash
npm run seed:minimal
```

- **marie.dupont@example.com** (candidat) — mot de passe : `Password123!`
- **enterprise@example.com** (recruteur) — mot de passe : `Password123!`

- **test:e2e** : exécution en mode headless (Chromium).
- **test:e2e:ui** : interface Playwright pour déboguer.

**Fichiers :**
- `login.spec.ts` : page Connexion (toujours exécuté).
- `cvs.spec.ts` : parcours Mes CV après login (optionnel) : titre « Mes CV » ; si au moins un CV, clic sur un CV → vue → « Éditer » → éditeur ; **création d’un CV** : bouton « Créer un nouveau CV » → modal « Choisir un modèle » → premier modèle → redirection vers la page du nouveau CV (ignoré si limite 5) ; **enregistrement éditeur** : ouvrir un CV → éditeur → bouton Enregistrer → toast « Modifications enregistrées » ; **téléchargement PDF** : page vue CV → bouton « Télécharger en PDF » → vérification du fichier .pdf téléchargé (nom et taille > 0) ; **suppression CV** : Mes CV → bouton « Supprimer ce CV » sur un CV → dialogue « Supprimer ce CV ? » → bouton Supprimer → toast « CV supprimé. » et liste mise à jour.

**Parcours Mes CV** : pour exécuter le test qui se connecte et ouvre Mes CV, définir les variables d’environnement (compte candidat de test) :

```bash
PLAYWRIGHT_TEST_EMAIL=marie.dupont@example.com PLAYWRIGHT_TEST_PASSWORD=Password123! npm run test:e2e
```

Sans ces variables, le test Mes CV est ignoré.
