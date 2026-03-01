Profile Page - Structure & UX/UI Détaillée
🎯 Layout Global de la Page Profil
┌─────────────────────────────────────────────────────────┐
│                    NAVBAR (Fixed Top)                    │
├─────────────────┬───────────────────────┬───────────────┤
│                 │                       │               │
│                 │    MAIN CONTENT       │  
│                 │    (Fluid)            │    
│                 │                       │     
│                 │  1. Profile Header    │    
│                 │  2. About             │ 
│                 │  3. Featured          │ 
│                 │  4. Activity          │ 
│                 │  5. Experience        │               │
│                 │  6. Education         │               │
│                 │  7. Licenses          │               │
│                 │  8. Skills            │               │
│                 │  9. Recommendations   │               │
│                 │ 10. Accomplishments   │               │
│                 │ 11. Interests         │               │
│                 │                       │               │
└─────────────────┴───────────────────────┴───────────────┘

📍 Ordre d'Affichage des Blocs (Main Content)
1. PROFILE HEADER (Hero Section) 🎭
Position: Tout en haut, full-width card
Contenu:
┌──────────────────────────────────────────────────────┐
│  Cover Photo (Gradient ou Image - 220px height)      │
│  ┌─────────────────────────────────────────────┐    │
│  │  [Photo Profile - 152x152px]                │    │
│  └─────────────────────────────────────────────┘    │
│                                                      │
│  Nom Complet (24px, bold)                    [Edit] │
│  Titre/Headline (16px, gray)                        │
│  Localisation (14px, gray) • 500+ relations         │
│  École/Entreprise actuelle (14px, blue link)        │
│                                                      │
│  [Open to work] badge (si activé)                   │
│                                                      │
│  Buttons Row:                                        │
│  [Open to] [Add section] [More ...]                 │
│                                                      │
│  Top Voices Badge / Creator Mode (si applicable)    │
└──────────────────────────────────────────────────────┘
UX/UI Details:

Cover: Hauteur 220px, cliquable pour changer
Avatar: 152x152px, border 4px white, positionnement absolu overlap cover
Open to work: Badge vert avec cadre animé autour de l'avatar
Buttons: Pills style, border radius 24px
Hover: Shadow elevation sur toute la card


2. ABOUT SECTION 📝
Position: Juste après le header
┌──────────────────────────────────────────────────────┐
│  À propos                                     [Edit] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  Description text (14px, line-height 1.5)           │
│  Max 3 lines puis "...voir plus"                    │
│                                                      │
│  [Voir plus] (si texte long)                        │
└──────────────────────────────────────────────────────┘
UX/UI:

Texte tronqué à 3 lignes (line-clamp)
"voir plus" expand inline
Padding: 24px
Max-width pour lisibilité


3. FEATURED (Mis en avant) ⭐
Position: Après About (si contenu existe)
┌──────────────────────────────────────────────────────┐
│  Mis en avant                                 [Edit] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│  │   POST   │  │  ARTICLE │  │  MEDIA   │         │
│  │ [Image]  │  │ [Image]  │  │ [Video]  │         │
│  │  Title   │  │  Title   │  │  Title   │         │
│  └──────────┘  └──────────┘  └──────────┘         │
│                                                      │
│  Horizontal scroll si > 3 items                     │
└──────────────────────────────────────────────────────┘
UX/UI:

Cards en horizontal scroll
Taille cards: 280x200px
Gap: 16px
Hover: elevation + scale(1.02)


4. ACTIVITY (Activité) 📊
Position: Après Featured
┌──────────────────────────────────────────────────────┐
│  Activité                                            │
│  ────────────────────────────────────────────────    │
│  1,234 abonnés                                       │
│                                                      │
│  Tabs: [Posts] [Commentaires] [Images] [Documents]  │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │  Most Recent Post Preview                  │     │
│  │  [Avatar] Name · 2h                        │     │
│  │  Post text preview...                      │     │
│  │  [Engagement stats]                        │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  [Afficher toutes les activités →]                  │
└──────────────────────────────────────────────────────┘
UX/UI:

Tabs navigation (border-bottom active state)
Preview du post le plus récent
CTA "Voir tout" vers page activité complète
Engagement metrics: likes, comments, shares


5. EXPERIENCE (Expérience) 💼
Position: Section principale #1
┌──────────────────────────────────────────────────────┐
│  Expérience                               [+ ✏️ 🖊️] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  Senior Product Manager              │     │
│  │ 48x48   Tech Corp                           │     │
│  │         Temps plein                         │     │
│  │         Jan 2022 - Présent · 2 ans 1 mois   │     │
│  │         Paris, France · Sur site            │     │
│  │                                             │     │
│  │         Description du poste...             │     │
│  │         [voir plus]                         │     │
│  │                                             │     │
│  │         🏆 Compétences: Product • Agile     │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  Product Manager                    │     │
│  │         Startup XYZ                         │     │
│  │         2019 - 2022 · 3 ans                │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  [Afficher toutes les expériences (5) →]            │
└──────────────────────────────────────────────────────┘
UX/UI:

Logo entreprise: 48x48px, border-radius 4px
Titre poste: 16px, bold, noir
Entreprise: 14px, clickable, blue
Dates: 14px, gray
Description: line-clamp 3 lignes
Skills badges: pills avec background gray-100
Divider entre chaque expérience
Collapse après 3 expériences → "Voir tout"


6. EDUCATION (Formation) 🎓
┌──────────────────────────────────────────────────────┐
│  Formation                                [+ ✏️ 🖊️] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  Université de Paris                │     │
│  │ 48x48   Master en Informatique             │     │
│  │         2015 - 2017                        │     │
│  │                                             │     │
│  │         Moyenne: 16/20                      │     │
│  │         Activités: Association robotique    │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  École d'Ingénieurs                 │     │
│  │         Licence Informatique               │     │
│  │         2012 - 2015                        │     │
│  └────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────┘
UX/UI:

Format identique à Experience
Logo école: 48x48px
GPA/Moyenne si renseigné
Activités parascolaires


7. LICENSES & CERTIFICATIONS 📜
┌──────────────────────────────────────────────────────┐
│  Licences et certifications               [+ ✏️ 🖊️] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  AWS Certified Solutions Architect  │     │
│  │ 48x48   Amazon Web Services (AWS)          │     │
│  │         Délivré: Fév 2023                  │     │
│  │         ID: AWS-12345678                    │     │
│  │         [Afficher les identifiants →]       │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Logo]  Professional Scrum Master I        │     │
│  │         Scrum.org                          │     │
│  │         Délivré: Jan 2022 · Pas d'expir.   │     │
│  └────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────┘
UX/UI:

Logo organisme: 48x48px
Badge "Verified" si vérifié
Lien vers credential externe
Date expiration si applicable


8. SKILLS (Compétences) 🎯
┌──────────────────────────────────────────────────────┐
│  Compétences                          [+ Passer test]│
│  ────────────────────────────────────────────────    │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │  Product Management              [Valider] │     │
│  │  23 validations                            │     │
│  │                                             │     │
│  │  👤👤👤 Sarah L., Marc D., et 21 autres    │     │
│  │  personnes valident cette compétence       │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │  Agile Methodologies             [Valider] │     │
│  │  18 validations                            │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │  UX Design                       [Valider] │     │
│  │  15 validations                            │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  [Afficher toutes les compétences (12) →]           │
└──────────────────────────────────────────────────────┘
UX/UI:

Top 3 skills affichées
Avatars des endorsers (max 3 visibles + count)
Button "Valider" pour endorser
Badge "Assessment passed" si test réussi
Skill assessment CTA dans header


9. RECOMMENDATIONS (Recommandations) ✍️
┌──────────────────────────────────────────────────────┐
│  Recommandations                      [Demander une] │
│  ────────────────────────────────────────────────    │
│                                                      │
│  Reçues (12)          Données (5)                    │
│  ─────────────        ─────────                      │
│                                                      │
│  ┌────────────────────────────────────────────┐     │
│  │ [Avatar] Sarah Martin                      │     │
│  │          Senior PM @ Tech Corp             │     │
│  │          A travaillé avec Marie chez...    │     │
│  │                                             │     │
│  │  "Marie est une Product Manager            │     │
│  │   exceptionnelle qui sait allier vision    │     │
│  │   stratégique et..."                       │     │
│  │   [voir plus]                              │     │
│  │                                             │     │
│  │   15 janvier 2024                          │     │
│  └────────────────────────────────────────────┘     │
│                                                      │
│  [Afficher toutes les recommandations →]            │
└──────────────────────────────────────────────────────┘
UX/UI:

Tabs: "Reçues" / "Données"
Avatar + nom recommender
Relation context
Texte line-clamp 4 lignes
Date de recommandation


10. ACCOMPLISHMENTS (Réalisations) 🏆
Sous-sections repliables:
┌──────────────────────────────────────────────────────┐
│  Réalisations                                        │
│  ────────────────────────────────────────────────    │
│                                                      │
│  ▼ Publications (3)                          [+]    │
│     • Article Name in Journal ABC                   │
│     • Research Paper on XYZ                         │
│                                                      │
│  ▼ Projets (5)                               [+]    │
│     • Open Source Contribution to React             │
│     • Personal Portfolio Website                    │
│                                                      │
│  ▼ Distinctions et prix (2)                  [+]    │
│     • Best Innovation Award 2023                    │
│     • Hackathon Winner                              │
│                                                      │
│  ▼ Langues (4)                               [+]    │
│     • Français - Langue maternelle                  │
│     • Anglais - Courant (C1)                        │
│     • Espagnol - Intermédiaire (B1)                 │
│                                                      │
│  ▼ Organisations (1)                         [+]    │
│     • Product Management Association                │
└──────────────────────────────────────────────────────┘
UX/UI:

Accordions collapsibles
Icône chevron rotate on expand
Chaque item cliquable
Add button par section


11. INTERESTS (Centres d'intérêt) ⭐
┌──────────────────────────────────────────────────────┐
│  Centres d'intérêt                                   │
│  ────────────────────────────────────────────────    │
│                                                      │
│  Tabs: [Entreprises] [Groupes] [Écoles] [Hashtags]  │
│                                                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐            │
│  │ [Logo]  │  │ [Logo]  │  │ [Logo]  │            │
│  │ Google  │  │ Apple   │  │ Meta    │            │
│  │ 25M     │  │ 18M     │  │ 20M     │            │
│  │ [Suivi] │  │ [Suivi] │  │ [Suivi] │            │
│  └─────────┘  └─────────┘  └─────────┘            │
│                                                      │
│  [Afficher tout (15) →]                             │
└──────────────────────────────────────────────────────┘
UX/UI:

Grid layout 3 colonnes
Logo + nom + follower count
"Suivi" button state
Horizontal scroll ou grid



UX/UI Patterns Utilisés
1. Progressive Disclosure

Contenu tronqué avec "voir plus"
Accordions pour sous-sections
Collapse après N items

2. Micro-interactions

Hover elevation sur cards
Button ripple effects
Smooth scroll to section
Edit icon apparaît au hover

3. Hierarchy Visuelle
css/* Titres de sections */
font-size: 20px;
font-weight: 600;
margin-bottom: 16px;

/* Contenu principal */
font-size: 16px;
line-height: 1.5;

/* Metadata */
font-size: 14px;
color: #666666;
4. Spacing System
css/* Entre sections */
margin-bottom: 24px;

/* Dans les cards */
padding: 24px;

/* Entre items */
gap: 16px;
```

### **5. Call-to-Actions**
- **Primary**: "Se connecter", "Envoyer message"
- **Secondary**: "S'abonner", "Plus"
- **Tertiary**: "voir plus", liens

### **6. Loading States**
- Skeleton loaders pour chaque section
- Shimmer animation
- Progressive enhancement

### **7. Empty States**
```
┌──────────────────────────┐
│    [Icon]                │
│    Ajoutez votre         │
│    expérience            │
│    [+ Ajouter]           │
└──────────────────────────┘
8. Edit Mode

Pencil icon (✏️) au hover
Modal/Inline edit
Auto-save draft
Cancel/Save buttons


🎨 Visual Styling Details
Cards
cssbackground: #FFFFFF;
border: 1px solid #E8E6E1;
border-radius: 8px;
box-shadow: 0 0 0 1px rgba(0,0,0,0.08);
padding: 24px;
margin-bottom: 8px;
Section Headers
cssdisplay: flex;
justify-content: space-between;
align-items: center;
margin-bottom: 16px;
padding-bottom: 12px;
border-bottom: 1px solid #E8E6E1;
Edit Buttons
cssopacity: 0;
transition: opacity 0.2s;

.section:hover .edit-btn {
  opacity: 1;
}