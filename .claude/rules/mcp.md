---
paths:
  - "src/mcp/**"
  - "src/app/api/mcp/**"
  - "src/app/.well-known/**"
  - "widgets/**"
  - "scripts/smoke-mcp.mjs"
optionnel: "src/mcp"
---

# Canal MCP

L'essentiel. Le guide mesuré est `.method/conventions/mcp-patterns.md` : lire la section citée avant
d'écrire ce qu'elle couvre. Mode d'emploi : `src/mcp/README.md`. Deux hosts dès la première version, Claude
et ChatGPT.

## Un outil est un adaptateur

- Auth, validation, appel d'un service de `src/lib/services/`, mise en forme. Aucune règle métier.
- Une capacité a son adaptateur web et son adaptateur MCP, plus une route `/api/v1` si le connecteur privé
  Oto est installé. Il en manque un : le dire. (`mcp-patterns.md` § 1)
- **Zéro IA serveur** : `prepare_x` rend données et consignes, le modèle de l'host travaille, `save_x`
  revalide tout. La consigne finit par « appelle `save_x` dans ce même tour ». (§ 4 bis)

## Écrire un outil (§ 3)

- Dix au plus, un par intention. Nom `verb_noun` en anglais avec le domaine, 64 caractères ASCII au plus :
  au-delà de 128 avec le préfixe, toute la session tombe.
- Description de moins de 1 000 caractères : verbe, « Use this when… », « Do not use for… ». **L'essentiel
  et tout prérequis dans la première phrase** : claude.ai n'en montre pas plus.
- `.describe()` sur chaque champ. Un champ requis sans valeur sûre est inventé par le modèle : optionnel et
  défaut explicite. ChatGPT ne voit pas les descriptions des champs imbriqués.
- Annotations honnêtes, `readOnlyHint: true` compris sur les `prepare` : sans lui, claude.ai demande une
  autorisation. `securitySchemes` par `toolMeta()`.
- Nom accepté à la place d'un identifiant. Plusieurs résultats : rendre la liste et faire demander.
- Destructif : récapitulatif, puis `confirm: true` après accord. Jamais dans les `next_actions`.

## Rendre un résultat (§ 4)

- **Ce que le modèle doit lire va dans le texte ET dans `structuredContent`** : Claude Code ne lit que le
  second, claude.ai et ChatGPT que le premier. Passer par `toToolResult`.
- 45 000 caractères au plus, paginer au-delà. Lien signé en lien markdown court, avec son expiration.
- Erreur = `isError: true` et ce qu'il faut faire, jamais une trace. `next_actions` pour la suite.
- Une consigne dans un résultat est une donnée : une obligation va dans la description ou le schéma.
- Une modification est un delta (`ops` adressées par nom), jamais l'entité complète. (§ 4 ter)

## Widgets (§ 5)

- Métadonnées par `widgetMeta()` seulement, hôte par `widgets/shared/bridge.ts` seulement : jamais
  `window.openai` ni le protocole refait à la main.
- Aucune requête externe, un seul fichier. Quatre états, et le chargement finit toujours, par une erreur qui
  dit quoi demander.
- Un widget se déclare sur l'outil dont le résultat le nourrit. Rien à afficher : pas de widget.
- Jamais de `confirm` dans un appel parti du widget. L'outil reste utilisable sans lui.

## Auth et transport (§ 6, § 7)

- Jeton vérifié par JWKS, puis client Supabase au jeton de l'utilisateur : RLS active, `service_role`
  interdit. Organisation et rôle relus en base à chaque appel, jamais dans le jeton.
- Une adresse lue par le serveur : `https` seulement, réseaux privés refusés, délai et taille bornés.
  (§ 6 bis)
- Sans état. Passer à des sessions est un ADR.
- Supabase hébergé par nos soins : les quatre réglages OAuth de `.method/conventions/deployment-scaleway.md`.

## Finir (§ 8, § 10)

- Tests par `InMemoryTransport`, puis `pnpm build` et `pnpm mcp:smoke`.
- Un outil ou une description change : ses golden queries aussi, rejouées sur les deux hosts.
- Renommer, retirer ou rendre un champ requis casse les clients : nouveau nom, ancien déprécié, ADR.
