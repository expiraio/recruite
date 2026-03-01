# Match Réel — Concept produit

**L’IA qui prédit la réussite dans le poste, pas seulement le matching de mots-clés.**

Document de concept et de positionnement pour une fonctionnalité différenciante de la CVthèque.

---

## 1. Problème actuel (non résolu sur le marché)

Aujourd’hui, les plateformes de recrutement font du **matching CV ↔ offre d’emploi** basé essentiellement sur des **mots-clés** (Java, 5 ans d’expérience, Paris…). Les conséquences :

| Problème | Impact |
|----------|--------|
| **Candidats sur-qualifiés ignorés** | Filtres trop rigides, bons profils exclus |
| **Reconversions invisibles** | Pas de prise en compte des trajectoires et du potentiel |
| **Surcharge pour les recruteurs** | 200 CV reçus dont une large partie ne convient pas vraiment |
| **Aucune prédiction de succès** | Personne ne prédit si la personne va **réussir et rester** dans le poste |

**Besoin non couvert aujourd’hui :** prédire la **compatibilité long terme**  
candidat ↔ poste ↔ culture d’entreprise, au-delà des compétences techniques.

---

## 2. Solution : le « Score de Réussite Prévisionnelle »

Lorsqu’un candidat postule (ou qu’un recruteur consulte un profil), la plateforme génère un **score global** basé sur **3 dimensions croisées**.

### 2.1 Dimension 1 — Compétences (enrichi)

- Pas seulement les mots-clés : **analyse sémantique** des projets réalisés, des responsabilités réelles, de la progression de carrière.
- Alignement avec les attentes du poste et de l’équipe.

### 2.2 Dimension 2 — Contexte de travail préféré (nouveau)

**Côté candidat :** questionnaire court (~5 min) à l’inscription ou en complément de profil :

- Travaille-t-il mieux **seul** ou **en équipe** ?
- **Startup / chaos** vs **processus structurés** ?
- Besoin d’**autonomie** ou de **cadre** ?
- Rythme **lent / profond** vs **fast-paced / multitâche** ?

**Côté recruteur :** l’entreprise remplit le **même type de questionnaire** pour le poste et l’équipe.

→ Matching **contexte candidat ↔ contexte poste/équipe**.

### 2.3 Dimension 3 — Signaux de trajectoire (vraiment nouveau)

L’IA analyse la **trajectoire de carrière** du candidat pour détecter des patterns :

- **Durée moyenne** dans les postes précédents
- **Progression logique** ou sauts de compétences
- **Secteurs** traversés
- Cohérence avec le type de poste proposé (stabilité vs mobilité, etc.)

---

## 3. Ce que voit le recruteur

Au lieu d’une simple liste de CV, le recruteur voit par exemple :

```
Marie D. — Score de réussite : 87 %
  ✅ Compétences : 91 %
  ✅ Contexte de travail : 89 %
  ⚠️ Trajectoire : 72 %
      (change de poste tous les 18 mois ; votre poste est orienté long terme)
```

**Alertes explicites :**  
*« Ce candidat est très fort techniquement mais son profil suggère un besoin d’autonomie élevé — votre équipe est très encadrée. Voulez-vous quand même le contacter ? »*

→ Décision **en connaissance de cause**, sur la **probabilité de succès réel**, pas seulement sur le CV.

---

## 4. Ce que voit le candidat

**Avant de postuler**, le candidat voit par exemple :

```
Ce poste vous correspond à 87 %

Ce qui matche bien :                    Ce qui peut poser problème :
  ✅ Vos compétences React                ⚠️ Poste très orienté présentiel
  ✅ Votre style de travail autonome      ⚠️ Stack technique que vous n’avez
     colle avec leur culture startup         pas encore (mais vous apprenez
                                             vite selon votre profil)
```

→ Le candidat **postule en connaissance de cause** ; moins de mauvaises surprises et de découragement.

---

## 5. Différenciation par rapport à l’existant

| Existant | Match Réel (CVthèque) |
|----------|------------------------|
| **LinkedIn, etc. :** matching mots-clés | Matching **contexte + trajectoire** en plus des compétences |
| **Tests de personnalité** (DISC, MBTI) isolés | Intégré **directement dans le process** de candidature |
| **Score de compatibilité** générique | Score **spécifique** poste + équipe + culture |
| Recruteur choisit sur le **CV** | Recruteur choisit sur la **probabilité de succès réel** |

---

## 6. Monétisation proposée

| Segment | Offre | Contenu |
|---------|--------|--------|
| **Candidat** | Gratuit | Score visible pour les candidats (niveau global + points forts / points d’attention) |
| **Recruteur** | Payant | Accès au **détail du score** (3 dimensions), **recommandations**, **alertes de compatibilité** |
| **Entreprise Premium** | Abonnement avancé | **Calibrage du modèle** sur leurs propres données de turnover (plateforme utilisée depuis 1 an+) : qui a réussi / qui est parti → modèle qui s’améliore avec leurs données |

---

## 7. Moat (avantage concurrentiel)

**Effet réseau sur la donnée :**

- Plus la plateforme a de données sur **qui a réussi dans quel contexte**, plus le score devient précis.
- Les entreprises qui renseignent turnover et rétention **alimentent le modèle**.
- Difficile à répliquer rapidement par les concurrents sans le même volume et la même qualité de données.

---

## 8. Synthèse pour la roadmap

| Priorité | Élément | Note | Statut |
|----------|--------|------|--------|
| 1 | **Questionnaire contexte** candidat (inscription / profil) | Prérequis pour la dimension 2 | ✅ Implémenté (profil → Plus → Contexte de travail) |
| 2 | **Questionnaire contexte** poste/équipe (côté recruteur/entreprise) | Prérequis pour la dimension 2 | ✅ Implémenté (création/édition offre) |
| 3 | **Modèle Compétences enrichi** (sémantique, projets, responsabilités) | Aligne avec le score existant, à enrichir | Existant (matching actuel) |
| 4 | **Signaux de trajectoire** (durée postes, secteurs, progression) | Nouveau bloc à concevoir (données CV + historique) | ✅ Implémenté (durée moyenne par poste) |
| 5 | **Score global + détail 3 dimensions** (recruteur) | UX et API | ✅ API + bloc sur fiche candidat (offerId en URL ou sélecteur) |
| 6 | **Vue candidat** (ce qui matche / ce qui peut poser problème) | Avant candidature | ✅ Page offre : carte « Score de réussite prévisionnelle » + 3 dimensions + forces / points d'attention |
| 7 | **Alertes et recommandations** recruteur | Règles métier + copy | ✅ Inclus dans `matchReel.alerts` |
| 8 | **Calibrage entreprise** (turnover, rétention) | Phase Premium / long terme | À faire |

---

*Document créé pour la CVthèque — Février 2026*
