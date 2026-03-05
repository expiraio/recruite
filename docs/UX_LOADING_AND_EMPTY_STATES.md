# UX — États de chargement et états vides

Ce document décrit les conventions utilisées dans la cvtheque pour les **états de chargement** et les **états vides**, afin de garder une expérience cohérente et accessible.

---

## 1. États de chargement

### Principe

- **Ne pas afficher uniquement un spinner** en plein écran pour les pages ou blocs qui ont une structure claire (liste, formulaire, détail).
- **Préférer un skeleton** qui reprend la structure de la page : même layout (nav, titre, cartes, lignes de tableau, etc.) avec des placeholders en `animate-pulse` et couleurs `bg-[var(--muted)]` / `bg-[var(--muted)]/70`.
- Annoncer l’état aux lecteurs d’écran avec un élément `role="status"` et `aria-live="polite"` contenant un texte du type « Chargement de… » dans un `<span className="sr-only">`.

### Exemples de pages avec skeleton

| Page / composant | Contenu du skeleton |
|------------------|----------------------|
| Recherche candidats | Grille de cartes candidat, filtre « dans la page », liste avec `aria-busy` |
| Devis (liste) | Grille de `DevisCardSkeleton` (déjà existant) |
| Devis (détail) | Nav, en-tête, carte contenu, boutons d’action |
| Devis paramètres | Nav, bloc titre, carte avec onglets + champs formulaire |
| Devis clients | Tableau avec en-têtes et lignes en pulse |
| Devis client [id] | Nav, titre, carte formulaire (labels + champs) |
| Devis factures | Liste de lignes facture + pagination |
| Bounties (liste) | En-tête, bouton, grille de cartes |
| Bounty [id] | En-tête, 2 colonnes (détails + candidatures scout) |
| Deals (liste) | Grille de cartes deal |
| Deal [id] edit | Nav, lien retour, carte formulaire |
| Talent Broker | En-tête, carte « En 3 étapes », grille de blocs |
| MyDealsList | Carte « Vos propositions » + lignes liste |
| Career GPS | Carte avec titre, chemins typiques, horizons, reconversion |
| Pre-Hire submissions | Carte avec titre + lignes mini-missions |
| Profils similaires | Carte avec titre + lignes profils |
| Historique versions profil | Carte avec titre + lignes versions |

### Composants réutilisables

- **Devis** : `DevisCardSkeleton` dans `app/dashboard/devis/page.tsx` pour les cartes de la liste.
- Les autres skeletons sont inline dans chaque page pour coller au layout réel.

---

## 2. États vides

### Principe

- Quand une liste ou un bloc est **vide après chargement** (0 résultat, 0 élément), afficher un **message explicite** et, si pertinent, un **CTA** (créer un devis, rechercher des candidats, etc.).
- Ne pas rendre le bloc complètement invisible (`return null`) sans proposer une alternative (skeleton pendant le chargement, puis message vide avec action).

### Exemples

| Contexte | Message type | Action(s) |
|----------|--------------|-----------|
| Aucun devis | « Aucun devis pour le moment » | Bouton « Créer un devis » |
| Aucun client (devis) | « Aucun client » | Lien « Nouveau client » |
| Aucun résultat recherche candidats | « Aucun candidat ne correspond… » | Réinitialiser filtres, conseils |
| Viviers vides | « Aucun vivier pour le moment » | « Rechercher des candidats », « Retour au tableau de bord » |
| Vivier sans membres | « Aucun candidat dans ce vivier » | « Rechercher des candidats » |
| Career GPS sans données | « Aucune donnée pour le moment » | Texte d’aide (compléter profil, consulter offres) |
| Profils similaires vides | « Aucun profil similaire trouvé » | — |
| Historique versions vide | « Aucune version enregistrée » | Texte explicatif |

---

## 3. Accessibilité

- **Chargement** : `aria-busy="true"` sur le conteneur concerné quand c’est pertinent (ex. liste de résultats).
- **Annonces** : `role="status"` et `aria-live="polite"` pour le message « Chargement de… » en `sr-only`.
- **Listes** : `role="list"` et `aria-label` sur les listes de résultats (ex. « Liste des candidats »).
- **Boutons d’action** : `aria-label` sur les icônes seules (ex. « Exporter les résultats en CSV », « Effacer le filtre »).

---

## 4. Composants partagés (page layout)

- **BackLink** (`components/dashboard/BackLink.tsx`) : lien « Retour » avec icône flèche, `href` et `label` optionnels (défaut : tableau de bord).
- **PageHeader** (`components/dashboard/PageHeader.tsx`) : en-tête de page avec titre (h1), description optionnelle et zone d’actions.

## 5. Cohérence visuelle

- Couleurs : `var(--muted)`, `var(--muted)/70`, `var(--muted)/50` pour les différents niveaux de placeholder.
- Bordures : `var(--border)` ou `var(--card-border)` selon le contexte.
- Les skeletons restent simples (rectangles, pas de texte fictif) pour éviter de donner l'impression de contenu déjà chargé.

## 6. Performance

- **LazyCandidateBlocks** : charge dynamiquement Career GPS, Pre-Hire submissions et Baromètre compétences sur la page d'accueil candidat.
- **AgentChatPopup** : chargé en dynamique dans le layout avec `ssr: false`.
