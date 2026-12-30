---
paths:
  - "src/lib/actions/**"
  - "src/lib/services/**"
  - "src/**/api/**"
  - "src/proxy.ts"
  - "next.config.ts"
  - ".env.example"
---

# Sécurité

## Validation des inputs

- Zod à l'entrée de toute action, route et outil MCP : longueurs bornées, valeurs fermées en `z.enum`,
  formats (`z.email()`, `z.uuid()`), nombre d'éléments d'une liste.
- Une adresse saisie par l'utilisateur ne va dans un `href` qu'en `https:` (`javascript:` s'exécute). Une
  adresse que le serveur lit lui-même : `mcp-patterns.md § 6 bis`.

## XSS Prevention

`dangerouslySetInnerHTML` seulement avec `DOMPurify.sanitize`, ou du JSON-LD écrit par nous.

## Origine des requêtes

Il n'y a **pas de jeton CSRF** dans les Server Actions : Next compare `Origin` à `Host`, rien de plus.

- Derrière un proxy qui réécrit `Host`, déclarer `serverActions.allowedOrigins`, sans joker.
- Une action reste appelable tant qu'elle est déployée : cela ne protège ni du rejeu ni du débit.
- Un Route Handler n'a aucune de ces protections.

## Rate Limiting

- Un compteur en mémoire ne limite rien en serverless : chaque instance repart de zéro. Il faut un stockage
  partagé ; une `Map` n'est admise qu'en développement, avec un commentaire qui le dit.
- L'adresse du client est le **dernier** segment de `x-forwarded-for` ; les premiers se falsifient.
- Cibles : connexion 5 par minute et par adresse, inscription 3 par heure, mot de passe oublié 3 par heure et
  par email, API sensible 60 par minute et par utilisateur.

## Idempotence

- **Double envoi** : une création facturable ou irréversible reçoit une clé (uuid généré côté client)
  portée par une contrainte `UNIQUE`.
- **Écrasement** : un `SELECT` puis `UPDATE` efface la modification d'un tiers. Filtrer sur la version lue
  (`.eq("updated_at", …)`) ; zéro ligne modifiée est un conflit à dire, jamais un succès.

## Secrets et en-têtes

- `NEXT_PUBLIC_` est lisible par tous. Un secret absent en production fait échouer au démarrage, jamais de
  valeur de repli. `.env.example` porte les noms, sans valeurs.
- **Aucune donnée personnelle dans un journal** : ni jeton, ni mot de passe, ni `formData` entier. Le nom de
  l'action et les identifiants suffisent. Une saisie invalide ne se journalise pas comme une erreur.
- `service_role` contourne la RLS : interdit sans ADR.
- En-têtes dans `next.config.ts` : `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`.
