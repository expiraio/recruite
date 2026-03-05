# Devis Pro — Fonctionnalités à implémenter (CDC v2)

Document dérivé du CDC technique, adapté au stack actuel : **Next.js, Prisma, PostgreSQL, React/TypeScript**.  
Aucune dépendance Python.

---

## Déjà en place

- Création / liste / détail / édition / suppression de devis
- Statuts : brouillon, envoyé, accepté, refusé, expiré
- Lignes : description, quantité, prix unitaire (HT en centimes)
- Référence auto (DEVIS-AAAA-NNN), client (nom, email, société), objet, validUntil, note
- Duplication, envoi par email (mailto), impression (fenêtre print)
- Filtres, tri, vue cartes/tableau

---

## 1. Module Clients (fiche client)

**Objectif** : Centraliser les clients pour réutiliser les infos sur les devis et le suivi commercial.

| Élément | Détail |
|--------|--------|
| **Modèle** | Nouvelle table `clients` (ou `devis_clients`) liée au recruteur : `recruiterId`, `companyName`, `contactName`, `email`, `phone`, `address` (JSON ou champs : street, postalCode, city, country), `taxId` (SIRET/TVA), `website`, `notes`, `preferredCurrency`, `paymentTerms`, `defaultVatRate`, `tags` (string[]). |
| **API** | CRUD : `GET/POST /api/recruiters/clients`, `GET/PATCH/DELETE /api/recruiters/clients/[id]`. Liste avec recherche (nom, email, SIRET, ville). |
| **UI** | Page liste clients (dashboard), page détail client, formulaire création/édition. Lors de la création/édition d’un devis : sélection d’un client existant (avec recherche) qui préremplit nom, email, société, devise, conditions de paiement ; possibilité de garder une saisie libre (sans client lié). |
| **Optionnel** | Contacts multiples par client, indicateurs (CA total, taux d’acceptation), import/export CSV. |

---

## 2. Devis — Champs et calculs fiscaux

**Objectif** : Aligner sur le CDC : HT, TVA, TTC, remises, multi-taux.

| Élément | Détail |
|--------|--------|
| **Devis** | Ajouter : `issueDate` (date d’émission, défaut aujourd’hui), `globalDiscountPercent` (remise globale %), `paymentTerms` (texte ou ref paramètre), `clientId` (FK optionnelle vers clients), `language` (FR/EN), `clientReference` (réf. client / n° bon de commande). Conserver `totalCents` comme total TTC (ou introduire `totalHtCents`, `totalTvaCents`, `totalTtcCents`). |
| **Lignes** | Étendre le JSON des lignes (ou table dédiée) : `unit` (unité : heure, jour, forfait, pièce…), `discountPercent` (remise ligne %), `taxRatePercent` (taux TVA). Calcul côté serveur : total HT ligne = qty × PU × (1 - remise%), TVA ligne = HT × taux%, TTC ligne = HT + TVA. |
| **Moteur de calcul** | 1) Total HT brut (somme des HT lignes). 2) Remise globale appliquée sur total HT. 3) Base TVA par taux, puis TVA totale. 4) Total TTC. Stocker les totaux sur le devis à chaque sauvegarde. |
| **Paramétrage TVA** | Table ou JSON de paramétrage (ex. taux 20 %, 10 %, 5.5 %, 0 %) avec libellé ; par défaut 20 % si non renseigné. |

---

## 3. Workflow et statuts

**Objectif** : Compléter le cycle de vie selon le CDC.

| Statut | Rôle |
|--------|------|
| **Brouillon** | Déjà présent. Modifiable. Transitions → Envoyé, Annulé. |
| **Envoyé** | Déjà présent. Lecture seule (sauf admin). → Vu, Accepté, Refusé, Expiré. |
| **Vu** | (Optionnel) Client a ouvert le devis (lien de suivi). → Accepté, Refusé. |
| **Accepté / Refusé / Expiré** | Déjà présents. Refusé : enregistrer un motif optionnel. |
| **Révisé** | Nouvelle version créée depuis un devis refusé/expiré ; lien `parentDevisId` pour traçabilité. |
| **Annulé** | Annulé avant envoi ; conservé en base, non supprimable. |

Implémentation : étendre l’enum `DevisStatus` (ajouter `seen`, `revised`, `cancelled` si besoin), gérer les transitions dans l’API (PATCH statut) et dans l’UI (boutons selon statut actuel).

---

## 4. Génération PDF professionnelle

**Objectif** : PDF téléchargeable avec mise en page claire et mentions légales.

| Élément | Détail |
|--------|--------|
| **Contenu** | En-tête (logo entreprise si dispo), numéro, dates émission/expiration, statut ; bloc expéditeur / destinataire ; tableau des lignes (description, qté, unité, PU HT, remise %, TVA %, total HT, total TTC) ; synthèse par taux de TVA ; totaux HT, remise globale, TVA, TTC ; conditions de paiement ; zone mentions légales / notes. |
| **Techno** | Côté serveur : génération HTML puis PDF (ex. **@react-pdf/renderer** en API Route, ou **puppeteer** / **playwright** en Node, ou lib type **jspdf** + html2canvas). Endpoint `GET /api/recruiters/devis/[id]/pdf` retourne un PDF. |
| **UI** | Bouton « Télécharger PDF » sur la page détail devis ; option « Imprimer » garde le flux actuel (fenêtre print) ou redirige vers le même PDF. |

---

## 5. Conversion devis → facture

**Objectif** : À partir d’un devis accepté, créer une facture.

| Élément | Détail |
|--------|--------|
| **Modèle** | Table `factures` (ou réutiliser `invoices` existant si contexte identique) : `devisId` (FK), `clientId`, numéro de facture, date d’échéance, statut (brouillon, envoyée, payée), montants (HT, TVA, TTC). Les lignes peuvent être copiées du devis ou référencées. |
| **API** | `POST /api/recruiters/devis/[id]/convert-to-invoice` (devis accepté uniquement) → crée la facture et renvoie son id. |
| **UI** | Sur la page détail d’un devis accepté : bouton « Créer la facture » qui appelle l’API puis redirige vers la fiche facture (ou liste factures). |

---

## 6. Paramétrage (paramètres entreprise / devis)

**Objectif** : Configurer numérotation, TVA, devises, modèles.

| Élément | Détail |
|--------|--------|
| **Numérotation** | Format configurable (ex. PREFIXE-AAAA-NNNN). Stockage du compteur par recruteur (ou par entreprise) dans une table `settings` ou dans le profil recruteur/entreprise. |
| **TVA** | Liste des taux (nom, taux %, code légal optionnel). Utilisée par défaut sur les lignes de devis. |
| **Devises** | Devises actives (ISO 4217), devise par défaut (ex. EUR). Taux de change : manuel en v1, optionnel API plus tard. |
| **Conditions de paiement** | Liste prédéfinie (à réception, 30 jours, 45 j fin de mois, etc.) utilisée sur le devis et le PDF. |
| **UI** | Page « Paramètres » ou « Paramètres Devis » (accessible aux rôles admin/responsable) : onglets ou sections Numérotation, TVA, Devises, Conditions de paiement. |

---

## 7. Tableau de bord analytique

**Objectif** : Vue synthétique du pipeline et des indicateurs.

| Élément | Détail |
|--------|--------|
| **Indicateurs** | Nombre de devis par statut ; CA total (devis acceptés) ; taux d’acceptation ; délai moyen de réponse ; devis expirant bientôt. |
| **API** | `GET /api/recruiters/devis/stats` (ou agrégations dans l’API liste avec paramètre `?stats=1`) : retourne des agrégats par statut, périodes, etc. |
| **UI** | Bloc ou page « Tableau de bord Devis » : cartes ou graphiques (ex. répartition par statut, évolution mensuelle). Réutiliser les composants existants (cards, charts si déjà en place). |

---

## 8. Envoi email intégré (hors mailto)

**Objectif** : Envoyer le devis par email depuis l’app (PDF en pièce jointe ou lien).

| Élément | Détail |
|--------|--------|
| **Backend** | Configuration SMTP (variables d’env ou table paramètres) ; envoi via Nodemailer ou Resend. Endpoint `POST /api/recruiters/devis/[id]/send-email` avec corps : `{ to, subject?, body? }`. Génération du PDF côté serveur puis pièce jointe (ou lien signé). |
| **UI** | Sur la page détail : bouton « Envoyer par email » qui ouvre un modal (destinataire, objet, message) puis envoie ; succès / erreur en toast. |

---

## 9. Historique et audit trail

**Objectif** : Traçabilité des modifications et des changements de statut.

| Élément | Détail |
|--------|--------|
| **Modèle** | Table `devis_audit_logs` (ou réutilisation de `SecurityAuditLog` / table générique) : `devisId`, `userId`, `action` (created, updated, status_changed, sent, etc.), `oldValues` (JSON), `newValues` (JSON), `createdAt`. |
| **API** | Enregistrer les événements à chaque mise à jour / changement de statut. `GET /api/recruiters/devis/[id]/history` pour afficher l’historique. |
| **UI** | Sur la page détail devis : section « Historique » listant les événements (date, utilisateur, action, résumé des changements). |

---

## 10. API RESTful et rôles

**Objectif** : Sécuriser et homogénéiser l’accès.

| Élément | Détail |
|--------|--------|
| **Authentification** | Déjà en place (session NextAuth). Vérifier que toutes les routes devis/clients sont protégées (recruteur ou admin). |
| **Rôles** | Selon CDC : Admin (tout), Responsable commercial (tous les devis), Commercial (ses devis), Comptable (lecture + factures). Adapter les contrôles dans les API (recruiterId, companyId) et les droits en lecture/écriture. |
| **API cohérente** | Réponses structurées (JSON), codes HTTP adaptés (200, 201, 400, 403, 404). Pagination sur les listes (devis, clients) si volumétrie. |

---

## Ordre d’implémentation suggéré

1. **Calculs fiscaux** (lignes + totaux HT/TVA/TTC, remises) — impact direct sur les écrans existants.
2. **Paramétrage minimal** (taux TVA par défaut, numérotation déjà en place, conditions de paiement en liste).
3. **Module Clients** (modèle + CRUD API + UI liste/détail + lien client sur le devis).
4. **PDF** (génération serveur + téléchargement).
5. **Statuts** (Vu, Révisé, Annulé) et **conversion devis → facture**.
6. **Envoi email** (SMTP + endpoint + modal).
7. **Tableau de bord** et **historique/audit**.

Ce document peut être utilisé comme backlog : chaque section = un lot de tâches à estimer et à planifier dans le sprint.
