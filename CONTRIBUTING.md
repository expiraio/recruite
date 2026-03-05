# Contribuer à CVthèque

## Documentation produit

- **Spécifications par module** : [docs/features/](docs/features/)
- **État d’avancement** : [docs/features/IMPLEMENTATION_STATUS.md](docs/features/IMPLEMENTATION_STATUS.md)
- **Prochaines étapes et priorités** : [docs/features/NEXT_TO_DEVELOP_AND_IMPROVE.md](docs/features/NEXT_TO_DEVELOP_AND_IMPROVE.md)

Consulter ces documents pour savoir ce qui est déjà implémenté, ce qui reste à faire et dans quel ordre aborder les évolutions.

## Démarrage

Voir [docs/PROJECT_COMPLETION.md](docs/PROJECT_COMPLETION.md) pour le quick start et le déploiement.

## Tests

```bash
npm run test
```

Les tests unitaires (Vitest) se trouvent à côté des modules concernés (ex. `src/lib/*.test.ts`).

## Erreurs API

Les routes recruteur renvoient les messages d’erreur en français (ex. liste candidatures, statistiques recrutement, bulk applications). En cas d’erreur 500, un message générique invitant à réessayer est retourné.

## Sécurité

Les routes recruteur et candidat sont protégées par `requireRecruiter()` / `requireCandidate()` (voir `src/lib/auth-utils.ts`). Les requêtes filtrent par `recruiterId` ou `companyId` (recruteur) et par `candidateId` (candidat) pour éviter tout accès cross-tenant. Pour toute nouvelle route, vérifier que les clauses `where` utilisent l'identifiant de la session.
