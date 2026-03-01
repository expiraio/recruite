# Configuration Stripe — Paiements & abonnements

Ce document décrit comment activer les paiements Stripe pour le plan Pro (abonnement mensuel avec essai 14 jours).

---

## 1. Compte Stripe

1. Créez un compte sur [dashboard.stripe.com](https://dashboard.stripe.com).
2. En développement, utilisez les **clés de test** (mode Test dans le Dashboard).
3. En production, basculez en mode Live et utilisez les clés live.

---

## 2. Produit et prix (Dashboard Stripe)

1. **Developers → API keys** : notez la **Secret key** (`sk_test_...` ou `sk_live_...`).
2. **Products** → **Add product** :
   - Name : `Plan Pro` (ou CVthèque Pro)
   - Description : optionnel
   - **Pricing** : récurrent, **Monthly**, montant **49 €** (ou votre prix).
3. Après création, ouvrez le **Price** et copiez l’**ID du prix** (`price_...`). C’est la valeur à mettre dans `STRIPE_PRICE_ID_PRO`.

---

## 3. Variables d’environnement

Ajoutez dans `.env` (ou votre hébergeur) :

```env
# Stripe — Billing plan Pro
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
STRIPE_PRICE_ID_PRO=price_xxxxxxxxxxxx

# Webhook (étape 4) — à ajouter après avoir créé le webhook
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxx
```

- **STRIPE_SECRET_KEY** : Secret key du Dashboard (API keys).
- **STRIPE_PRICE_ID_PRO** : ID du prix mensuel Pro créé à l’étape 2.
- **STRIPE_WEBHOOK_SECRET** : signing secret du webhook (étape 4).

Sans ces variables, la page Plans affiche « Stripe non configuré » et le checkout est désactivé.

---

## 4. Webhook Stripe

Le webhook met à jour le profil recruteur (abonnement actif, fin de période, échec de paiement).

### 4.1 URL du webhook

- **En local** : utilisez [Stripe CLI](https://stripe.com/docs/stripe-cli) pour transférer les événements vers votre serveur :
  ```bash
  stripe listen --forward-to localhost:3000/api/webhooks/stripe
  ```
  La CLI affiche un **Webhook signing secret** (`whsec_...`) à mettre dans `STRIPE_WEBHOOK_SECRET`.

- **En production** : **Developers → Webhooks → Add endpoint** :
  - **Endpoint URL** : `https://votre-domaine.com/api/webhooks/stripe`
  - **Events to send** : sélectionnez les événements suivants :
    - `checkout.session.completed`
    - `customer.subscription.updated`
    - `customer.subscription.deleted`
    - `invoice.payment_failed`
  - Après création, ouvrez le webhook et révélez le **Signing secret** → copiez dans `STRIPE_WEBHOOK_SECRET`.

### 4.2 Vérification de la signature

La route `POST /api/webhooks/stripe` lit le corps brut de la requête (`request.text()`) et vérifie la signature Stripe. Ne pas parser le corps en JSON avant l’appel à `stripe.webhooks.constructEvent`.

---

## 5. Flux métier

| Événement | Action |
|-----------|--------|
| **checkout.session.completed** | Mise à jour du profil : plan Pro, statut actif, date de fin de période, limite de contacts (50). |
| **customer.subscription.updated** | Mise à jour du statut et de la date de fin de période ; prise en compte de `cancel_at_period_end`. |
| **customer.subscription.deleted** | Passage au plan Starter, réinitialisation de la limite de contacts (5). |
| **invoice.payment_failed** | Statut `past_due` + envoi d’un email invitant à mettre à jour le moyen de paiement. |

---

## 6. Cartes de test (mode Test)

- **Paiement réussi** : `4242 4242 4242 4242`
- **Paiement refusé** : `4000 0000 0000 0002`
- **Authentification 3D Secure** : `4000 0025 0000 3155`

Date d’expiration future, CVC quelconque (ex. 123).  
[Documentation Stripe — cartes de test](https://stripe.com/docs/testing#cards)

---

## 7. Résumé des routes API billing

| Route | Méthode | Rôle | Description |
|-------|---------|------|-------------|
| `/api/billing/create-checkout-session` | POST | Recruteur | Crée une session Stripe Checkout (plan Pro, essai 14 j si premier abonnement). |
| `/api/billing/customer-portal` | POST | Recruteur | Redirige vers le portail client Stripe (factures, moyen de paiement). |
| `/api/billing/cancel-subscription` | POST | Recruteur | Résiliation en fin de période ou immédiate (`cancelNow: true`). |
| `/api/billing/reactivate-subscription` | POST | Recruteur | Annule la résiliation en fin de période. |
| `/api/billing/invoices` | GET | Recruteur | Liste des factures payées. |
| `/api/billing/payment-method` | GET | Recruteur | Dernière carte enregistrée (marque, 4 derniers chiffres). |
| `/api/webhooks/stripe` | POST | Stripe | Réception des événements Stripe (ne pas appeler manuellement). |

---

*Document CVthèque — Billing Stripe*
