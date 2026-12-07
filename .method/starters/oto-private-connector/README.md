# Starter : connecteur privé Oto

**Statut : prêt.** Fichiers écrits et éprouvés le 2026-12-01 sur une copie jetable du template
(`git archive` de 013a2fc), starter `supabase-auth` installé, Supabase local : migration, RLS, clé
révoquée et expirée refusées, jeton signé accepté par l'API de données en HS256 **et** en ES256,
route `/api/v1/status` appelée avec une clé créée à l'écran (200) puis révoquée (401), définition
générée et validée par le profil Custom API. La clé d'API suit l'option 1 d'ADR-003
(acceptée le 2026-12-02). Restent à faire sur un vrai projet : le contrôle à blanc
d'Oto et la clé posée dans une organisation Oto (« Points ouverts »).

Ce starter expose les opérations métier de l'application comme **connecteur privé** d'une
organisation sur une instance Oto (oto.now). Les assistants de cette organisation (Claude,
ChatGPT, Le Chat) les appellent alors depuis le connecteur Oto, à côté des pages, tableaux et
procédures de l'organisation. Une procédure Oto peut les enchaîner.

## Quand l'activer

Le client utilise Oto **hors** de l'application, et ses assistants doivent agir dans l'application :
lire un dossier, générer un document, faire avancer un statut. Décision de cadrage (`/plan`),
jamais par défaut.

## Avec quoi il se combine

| | Ce starter | Canal MCP du template (`src/mcp/`) | Starter `oto-platform` |
|---|---|---|---|
| Où vit Oto | sur une instance Oto à part | nulle part | **dans** l'application |
| Ce que l'assistant branche | le connecteur Oto | le connecteur de l'application | le connecteur de l'application, qui devient un Oto |
| Widgets dans la conversation | non | oui | oui |
| Compatible avec ce starter | — | **oui, ensemble, ou retiré au profit du connecteur** | non : `oto-platform` sert déjà les fonctions métier |

Par défaut, ce starter **s'ajoute** au canal MCP du template : une application peut servir ses
outils MCP à ses utilisateurs directs (avec ses widgets), et les mêmes opérations à une
organisation Oto par son connecteur privé. Il peut aussi **le remplacer** (§ ci-dessous).

### Connecteur seul, canal MCP du template retiré

**Quand** : tous les assistants du client passent par Oto (aucun utilisateur ne branche
l'application directement), et aucun widget n'est attendu dans la conversation. Décision de
cadrage, écrite dans un **ADR du projet** (« Assistant par Oto, canal MCP du template retiré ») :
contexte, raison du retrait, liste retirée, une capacité = un service et deux adaptateurs (Server
Action, route `/api/v1`). Modèle : ADR-006 de 99deco.

**À retirer**, dans la story de setup :
- `src/mcp/`, `src/app/api/mcp/`, `src/app/.well-known/` et les rewrites `oauth-protected-resource` de `next.config.ts` ;
- `widgets/`, le script `widgets:build` (et son appel dans `build`), `-p widgets/tsconfig.json` de `type-check`, `"widgets"` de l'`exclude` de `tsconfig.json` ;
- `scripts/smoke-mcp.mjs`, les scripts `mcp:smoke` et `mcp:inspect`, les tests `mcp-*` de `tests/` ;
- les dépendances `@modelcontextprotocol/*` et `mcp-handler`, et leurs lignes de `tech-stack.md` ;
- dans `api-v1-test.ts`, le test de parité avec l'outil MCP (la parité se teste entre action et route) ;
- `CLAUDE.md § Projet`, la section « Canal MCP » de `README.md` et la table « Helpers MCP » de `component-registry.md`, qui citent `src/mcp/`.

Les globs du tag `mcp` restent dans `_index.md` : sans `src/mcp/`, `check:framework` le sait non
installé, et le tag `oto-connector` continue de charger les règles de parité (`_index.md § Capacités non installées`).

## Prérequis

- Starter `supabase-auth` installé : base, RLS et identité des personnes.
- L'application est servie sur une **adresse publique en `https`, port 443**. Oto refuse une adresse
  interne, `http`, ou un autre port, et le contrôle se refait à chaque appel. Une préversion à
  adresse changeante ne convient pas : la `base_url` est fixée dans la définition.
- **Le domaine définitif est choisi avant de distribuer la première clé.** Oto lie chaque clé posée à
  l'origine de `base_url` : un changement de domaine les invalide toutes, et chaque personne doit
  reposer la sienne.
- L'instance Oto est en version 2.2.0 ou plus (`bearer` en `byo_user`, `save_private_connector`).
- Une organisation sur l'instance Oto, et quelqu'un de son équipe plateforme pour enregistrer la
  définition. Aujourd'hui, seule l'équipe plateforme d'Oto écrit une définition, par l'outil MCP
  d'administration (`admin_connector`, `save_private_connector`, dont le premier temps est un
  contrôle à blanc).

## La règle : un service, trois adaptateurs

`mcp-patterns.md § 1` dit qu'une capacité tient en **un service et deux adaptateurs**, l'action et
l'outil MCP. Avec ce starter, une capacité exposée à Oto en a **trois** :

```
                   ┌─ Server Action   → écrans de l'application
service métier ────┼─ outil MCP       → assistant branché sur l'application
(lib/services)     └─ route /api/v1   → connecteur privé Oto
```

- La route est un adaptateur fin, comme les deux autres : clé d'API vérifiée, puis `safeParse` du
  **même schéma Zod** que l'action et l'outil, appel du service, réponse JSON. Aucune règle métier
  dans la route.
- `api-patterns.md` réserve les Route Handlers aux intégrations qui appellent une URL : c'est le cas
  d'Oto. Les routes vivent sous `src/app/api/v1/`, à côté de `/api/mcp`.
- Une capacité absente d'un des trois adaptateurs se dit dans la story, comme aujourd'hui pour deux.

### Pourquoi pas l'API de Supabase ni une edge function

- **L'API CRUD de Supabase (PostgREST)** expose les tables, pas les opérations. Les règles métier
  vivent dans les services (« pas de document si une alerte bloque », « figé après validation ») :
  un appel direct aux tables les contournerait. Oto attend des fonctions qui ont un sens, pas des
  lignes.
- **Une edge function** tourne sur un autre moteur (Deno) et se déploie à part : il faudrait y
  recopier les services. La route Next les appelle là où ils sont.

## Le contrat de l'API vu par Oto

La définition est un `connector.yaml` du format des connecteurs partagés, restreint par le
**profil Custom API** de `@otomata_tech/connectors` (module `custom-api` : `validate`,
`toDefinition`, `fromOpenApi`). Ce qui en découle pour les routes :

| Contrainte d'Oto | Conséquence pour les routes |
|---|---|
| `base_url` fixe, `https`, port 443, sans query | `https://<domaine>/api/v1` ; aucune adresse absolue ailleurs |
| Chemin relatif par fonction, paramètres en chemin, query ou corps JSON | une route par opération, des noms stables (`/dossiers/{id}`, `/dossiers/{id}/bat`) |
| 100 fonctions et 256 Ko au plus par définition | une définition par produit, pas par table |
| Réponse de 4 Mio au plus | toute liste est paginée et bornée ; un contenu lourd passe par un lien |
| Aucune redirection suivie | `base_url` est l'adresse finale : ni `www` vers domaine nu, ni barre finale, ni renvoi vers la page de connexion |
| Nom de connecteur unique sur l'instance, espace égal au nom | `custom_<produit>` choisi avec l'équipe plateforme ; aucun logo possible (`logo_domain` n'est pas lu pour un connecteur privé) |
| Un **exemple validé** par fonction, obligatoire | chaque schéma d'entrée porte au moins un exemple réaliste |
| Pagination par curseur ou numéro de page lu dans la réponse, jamais par une URL | `{ items, next_cursor }` sur toute liste, pas de lien « page suivante » |
| Aucune sortie en fichier (`output.file` refusé) | un document produit (PDF…) est rendu comme **lien signé** du stockage, court (minutes) ; pour Oto c'est une simple chaîne, l'assistant le suit lui-même |
| Aucune valeur secrète dans la définition, ni valeur fixe qui y ressemble | la clé vient du compte Oto, jamais d'une constante |
| Authentification V1 : `none`, `api_key`, `bearer`, `basic`, `oauth2_client_credentials` | une clé d'API de l'application, envoyée en `Authorization: Bearer` (ADR-003) |
| Les erreurs sont lues par statut | 400 (entrée), 401 (clé refusée), 403 (droit), 404, 409 (état métier), 422 (règle métier) ; corps `{ error: { code, message } }`, message lisible par un assistant |

Contraintes confirmées par l'équipe plateforme d'Oto (Alexis Laporte, 2026-12-02).

Côté Oto, les fonctions sont servies sous l'espace de l'organisation : `custom_<produit>.<fonction>`
pour une lecture, `custom_<produit>_act.<fonction>` pour une écriture. Une écriture passe par la
validation habituelle de l'assistant. La classe (`read`, `write`) se déclare par fonction dans la
définition.

## La définition, générée et non écrite à la main

Écrite à la main, une définition diverge du code. Le starter la **génère** :

1. chaque route déclare son contrat dans `src/lib/api/contract.ts` (`defineContract`) : nom de la
   fonction chez Oto, méthode, chemin, schéma Zod d'entrée et de sortie, exemple, classe `read` ou
   `write`. Une route sans contrat dans `API_CONTRACTS` fait échouer le test ;
2. `pnpm oto:definition` assemble ces contrats en OpenAPI 3.1 (`z.toJSONSchema`), le passe à
   `fromOpenApi` de `@otomata_tech/connectors/custom-api`, complète `connector` (nom et espace
   `custom_<produit>`, libellé, description, `modes: [byo_user]`), ajoute à la table d'erreurs
   standard le 409 (état métier), puis vérifie le tout par `validate` et par les contrôles d'Oto
   qui ne demandent pas de réseau (`https`, port 443, ni query ni identifiants, espace = nom) ;
   `--check` n'écrit rien et échoue si le fichier diffère ;
3. le fichier produit (`oto/connector.json`) est commité. Le test « à jour » échoue s'il ne
   correspond plus aux contrats, comme la sortie de la fabrique de `connectors`.

L'authentification se déduit du schéma `http bearer` du document : `auth.kind: bearer`, un champ
`token` secret tenu par le compte Oto, jamais rempli dans la définition. Le paquet ne publie que
ses sources TypeScript : le script les charge par le module runner de Vite (`runnerImport`, alias
`@/` résolu comme dans les tests) ; Vitest les transforme seul.

L'équipe plateforme d'Oto enregistre ce fichier, d'abord en contrôle à blanc, puis pour de bon.
Chaque enregistrement crée une version, et l'on peut revenir à une précédente.

## Fichiers

| Source (starter) | Destination | Rôle |
|---|---|---|
| `api-keys-migration.sql` | `supabase/migrations/<horodatage>_api_keys.sql` | table `api_keys` (ADR-003), RLS, privilèges par colonne, fonction `verify_api_key` |
| `api-key.ts` | `src/lib/api/api-key.ts` | clé (forme, hachage), vérification en base, jeton signé de la personne : tout le choix d'option d'ADR-003 tient ici |
| `api-route.ts` | `src/lib/api/route.ts` | `apiRoute` : clé, `safeParse` du contrat, service, erreurs `{ error: { code, message } }`, journal ; `ApiError` pour un refus métier 403, 404, 409, 422 |
| `example-route.ts` | `src/app/api/v1/status/route.ts` | `GET /api/v1/status`, sur le service de `get_status` |
| `contract.ts` | `src/lib/api/contract.ts` | `defineContract`, `API_CONTRACTS`, `OTO_CONNECTOR` (identité à personnaliser) |
| `oto-definition.mjs` | `scripts/oto-definition.mjs` | génération de `oto/connector.json` |
| `schemas-api-keys.ts` | `src/lib/schemas/api-keys.ts` | schémas partagés du formulaire et des actions |
| `api-keys-service.ts` | `src/lib/services/api-keys-service.ts` | lister, créer (clé rendue une fois), révoquer, sous le client de la personne |
| `api-keys-actions.ts` | `src/lib/actions/api-keys.ts` | `createApiKeyAction`, `revokeApiKeyAction` |
| `api-key-create-form.tsx` | `src/components/api-keys/api-key-create-form.tsx` | formulaire de création, clé montrée une seule fois |
| `api-key-revoke-button.tsx` | `src/components/api-keys/api-key-revoke-button.tsx` | révocation confirmée |
| `api-keys-page.tsx` | `src/app/(dashboard)/settings/api-keys/page.tsx` | écran « Clés d'API » : créer, nommer, révoquer ses clés |
| `api-v1-test.ts` | `tests/unit/api-v1.test.ts` | clé absente, mal formée, révoquée ou expirée (401), entrée invalide (400), parité avec l'outil MCP, jetons HS256 et ES256, routes couvertes par un contrat, définition à jour |
| `api-keys-db-test.ts` | `tests/integration/api-keys-db.test.ts` | sur Supabase **local** seulement (`API_KEYS_DB_TEST=1`) : RLS, hachage SQL = hachage TS, révoquée et expirée refusées, dernier usage, jeton accepté par l'API de données et RLS de la personne |

Le route group est `(dashboard)`, celui du template ; un projet qui l'a renommé adapte la
destination de l'écran.

## Installation (story de setup)

1. Starter `supabase-auth` installé, puis les fichiers ci-dessus.
2. Dépendances de développement (génération et tests seulement, rien au runtime) :

   ```bash
   pnpm add -D "@otomata_tech/connectors@github:oto-now/connectors#<sha du tag vX.Y.Z>&path:/ts" ajv
   ```

   Épingle par le sha du dernier tag (éprouvé : `v1.259.0`, `03ff7c1259e7717de0306a63bcfff90f47c02bed`),
   comme les hôtes du paquet (`docs/release.md` du dépôt `connectors`), et ligne dans
   `tech-stack.md`. `ajv` est le validateur JSON Schema que le profil reçoit en paramètre.
3. `package.json` : `"oto:definition": "node scripts/oto-definition.mjs"`.
4. `OTO_CONNECTOR` de `contract.ts` : nom `custom_<produit>`, libellé, description, adresse
   publique `https://<domaine>/api/v1`. Puis `pnpm oto:definition` et commit de `oto/connector.json`.
5. Variables d'environnement du serveur (jamais `NEXT_PUBLIC_`), une des deux :
   - `SUPABASE_JWT_SIGNING_KEY` : clé privée JWK (ES256 ou RS256, avec son `kid`), importée dans
     le projet Supabase (Authentication, JWT Keys) et **en usage** : elle doit être la clé
     courante ou une clé précédemment utilisée, non révoquée. Une clé en attente (« standby »)
     ne signe rien que Supabase accepte. Générée par `supabase gen signing-key --algorithm ES256` ;
   - `SUPABASE_JWT_SECRET` : le secret partagé historique (HS256), projet qui ne l'a pas révoqué,
     ou Supabase local.

   À ajouter à `.env.example` sans valeur.
6. `src/components/nav-items.ts` : `{ href: "/settings/api-keys", label: "Clés d'API", icon: Key }`.
7. `component-registry.md` : les deux composants, les deux actions, les schémas, le service, et une
   table « API `/api/v1` » (`apiRoute`, `ApiError`, `defineContract`, `API_CONTRACTS`,
   `OTO_CONNECTOR`, `authenticateApiKey`, `generateApiKey`, `hashApiKey`). `check:framework`
   refuse un composant absent du registry.
8. Le proxy de `supabase-auth` laisse `/api` public : la route fait sa propre auth (401 +
   `WWW-Authenticate: Bearer`), rien à changer.

Une nouvelle route : son service, son schéma, son contrat dans `API_CONTRACTS`, le fichier
`route.ts` d'une ligne (`apiRoute(contrat, (caller, input) => service(caller, input))`), puis
`pnpm oto:definition`.

## Sécurité

- **Clé** : `ak_<préfixe de 8>_<43 caractères>` (256 bits), générée par l'application, montrée une
  seule fois, gardée **hachée** (SHA-256, colonne non lisible par la personne), préfixe visible
  pour la reconnaître, révocable, avec sa date de dernier usage. Jamais dans un log ni dans une
  réponse.
- **Vérification** : `verify_api_key(p_key)`, `SECURITY DEFINER`, appelable par `anon`, reçoit la
  clé entière et la hache elle-même (un hachage volé ne sert à rien) ; révocation et expiration
  relues à chaque appel.
- **Droits** : un appel par clé n'a jamais plus de droits que la personne qui l'a créée : jeton
  `authenticated` de 5 minutes à son nom (claim `api_key` pour le journal), la RLS reste la
  frontière (ADR-003). `service_role` reste interdit.
- **Fichiers** : un lien signé court, par appel, jamais un lien permanent.
- **Journal** : chaque appel par clé est attribué à la clé et à sa personne (préfixe, id de clé,
  personne, statut), sur la sortie du serveur.
- **Entrées** : non fiables, comme un formulaire public. Zod partout ; l'appartenance à
  l'organisation est garantie par la RLS et par le service.

## Critères de fin de la story de setup

Éprouvés sur la copie jetable du 2026-12-01 (« Statut ») ; à rejouer sur le projet :

- [x] Une clé créée à l'écran appelle `GET /api/v1/status` avec succès. Révoquée, elle reçoit 401.
- [x] Une route refuse une entrée invalide en 400, avec le message du schéma.
- [x] La même capacité répond pareil par l'outil MCP et par la route (test de parité).
- [x] `pnpm oto:definition` produit une définition que `validate` accepte, et le test « à jour » passe.
- [ ] Le contrôle à blanc d'Oto (`save_private_connector`, premier temps) ne remonte aucun problème :
  à faire sur un vrai projet (équipe plateforme d'Oto).
- [ ] Dans l'organisation Oto de test, une clé posée à l'écran Connecteurs fait répondre la fonction
  depuis un assistant : à faire sur un vrai projet.

## Décisions (JB, 2026-12-02)

- **Jeton court** signé à chaque appel (ADR-003, option 1) : rien à renouveler pendant une session.
- **Clé par personne** (`byo_user`), pas de clé d'organisation. La clé porte la personne ;
  l'organisation vient de la RLS du projet.
- **Clé sans échéance** : l'écran ne propose pas de durée, une clé vaut jusqu'à sa révocation.

## Points ouverts

1. **Clé de signature importée.** Un projet Supabase aux clés asymétriques doit importer sa propre
   clé de signature et la mettre en usage (rotation) : à faire à la création du projet, avant les
   premiers utilisateurs. La doc Supabase prévient : « If you mint your own JWTs using a key you've
   imported, the verification may fail » ; éprouvé en local (CLI 3.5.0), à confirmer sur le projet
   réel.
2. **Débit.** Aucune limite de débit sur `/api/v1` (`security-patterns.md § Rate Limiting` : 60 par
   minute et par personne, store partagé). À poser par le projet avec son store.
3. **Parité en `verbose`.** Tant que l'auth du canal MCP n'est pas activée (`TODO(S01)` de
   `src/mcp/tools/get-status.ts`), l'outil appelle `getStatus(null, …)` et la route
   `getStatus(appelant, …)` : le détail par composant diffère. Le test de parité compare donc
   l'appel non détaillé.
