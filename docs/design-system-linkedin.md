# LinkedIn Design System – Intégration CVthèque

Ce document décrit les tokens et classes du design system LinkedIn intégrés dans `src/app/globals.css` et comment les utiliser.

## Principes

- **Professional & Trustworthy** : design sobre, couleurs de marque (bleu LinkedIn).
- **Clear & Efficient** : navigation claire, CTAs en pill (border-radius 24px).
- **Accessible** : `focus-visible`, `prefers-reduced-motion`, `prefers-contrast`, `.sr-only`.
- **Mobile-first** : breakpoints et `.btn-mobile` (min-height 44px).

## Variables CSS (`:root`)

### Couleurs

| Variable | Usage |
|----------|--------|
| `--primary`, `--primary-hover` | CTA, liens (alignés LinkedIn blue) |
| `--linkedin-blue-dark`, `--linkedin-blue`, `--linkedin-blue-light` | Référence palette |
| `--success-green`, `--error-red`, `--warning-amber` | Statuts |
| `--gray-100` … `--gray-900` | Neutres (backgrounds, texte, bordures) |
| `--bg-hover`, `--bg-selected`, `--bg-wash` | États interactifs |

### Typographie

- `--text-h1` à `--text-h4`, `--text-body-large`, `--text-body`, `--text-small`
- `--weight-regular` à `--weight-bold`

### Spacing (grille 8px)

- `--space-1` (4px) à `--space-16` (64px)

### Layout

- `--layout-max: 1128px` (conteneur principal)
- `--navbar-height`, `--navbar-height-mobile`, `--mobile-nav-bottom-height`
- `--breakpoint-xs` à `--breakpoint-xl`

### Motion

- `--ease-in-out`, `--ease-out`, `--ease-in`
- `--duration-fast` (150ms), `--duration-normal` (250ms), `--duration-slow` (350ms)

## Classes utilitaires

### Cartes

- **`.card-linkedin`** (existant) : carte feed, bordure légère, hover shadow.
- **`.linkedin-card`** : même idée avec padding/spacing LinkedIn (20px 24px).

### Boutons

- **`.btn-primary-li`** / **`.btn-primary-linkedin`** : pill, bleu, hover shadow.
- **`.btn-secondary-li`** / **`.btn-secondary-linkedin`** : contour bleu, fond transparent.
- **`.btn-text-li`** : texte gris, hover fond léger.
- **`.btn-mobile`** : min-height 44px pour touch.

### Formulaires

- **`.ui-input`** (existant) : champ standard.
- **`.linkedin-input`** / **`.input-linkedin`** : bordure grise, focus bleu 2px.
- **`.search-input-li`** : fond `--secondary`, focus blanc + ring bleu.

### Navigation / overlays

- **`.dropdown-menu-li`** : conteneur dropdown.
- **`.dropdown-item-li`**, **`.dropdown-item-li.danger`**, **`.dropdown-divider-li`**.
- **`.modal-overlay-li`**, **`.modal-container-li`**, **`.modal-header-li`**, **`.modal-body-li`**, **`.modal-footer-li`**.
- **`.search-dropdown-li`**, **`.search-result-item-li`**.

### Badges

- **`.badge-connection-first`** : bleu clair (1er degré).
- **`.badge-connection-second`** : gris.
- **`.badge-success-li`** : vert.
- **`.badge-new-li`** : bleu « New ».

### États vides & chargement

- **`.empty-state-li`**, **`.empty-state-title-li`**, **`.empty-state-description-li`**.
- **`.skeleton-li`**, **`.skeleton-avatar-li`**, **`.skeleton-text-li`**, **`.skeleton-text-li.short`**.
- **`.spinner-li`** : cercle bleu tournant.

### Divers

- **`.divider-li`** : ligne de séparation.
- **`.avatar-li`**, **`.avatar-xs`** … **`.avatar-xl`** : avatars ronds.
- **`.interactive-li`** : hover/active/selected.
- **`.toast-li`**, **`.toast-li.success`**, **`.toast-li.error`**.

### Accessibilité

- **`.sr-only`** : visible uniquement pour les lecteurs d’écran.
- **`*:focus-visible`** : outline bleu 2px (défini globalement).
- **`@media (prefers-reduced-motion: reduce)`** : animations et transitions raccourcies.
- **`@media (prefers-contrast: high)`** : bordures renforcées sur cartes et boutons.

## Animations

- **`.animate-fadeIn`**, **`.animate-slideUp`**, **`.animate-spin`**
- Keyframes : `fadeIn`, `slideUp`, `spin`, `shimmer` (déjà présents)

## Utilisation recommandée

- Utiliser les **variables** (`var(--primary)`, `var(--space-4)`, etc.) dans les composants pour rester cohérent.
- Préférer **`.card-linkedin`** et **`.feed-container`** pour le feed et les cartes existantes.
- Pour de nouveaux blocs type LinkedIn (modales, dropdowns, recherche), utiliser les classes **`-li`** ou **`-linkedin`**.
- Les boutons pill existants (landing, dashboard) peuvent progressivement utiliser **`.btn-primary-li`** / **`.btn-secondary-li`** pour un rendu 100 % aligné LinkedIn.
