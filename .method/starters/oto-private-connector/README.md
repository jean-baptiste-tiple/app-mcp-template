# Starter : connecteur privé Oto

**Statut : proposé.** Les fichiers de la table « Fichiers » sont à écrire. Les deux points ouverts sont
listés en fin de document. Le premier projet à l'activer les écrira, puis ils seront repris ici.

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
| Compatible avec ce starter | — | **oui, les deux ensemble** | non : `oto-platform` sert déjà les fonctions métier |

Ce starter **s'ajoute** au canal MCP du template, il ne le remplace pas. Une application peut servir
ses outils MCP à ses utilisateurs directs (avec ses widgets), et les mêmes opérations à une
organisation Oto par son connecteur privé.

## Prérequis

- Starter `supabase-auth` installé : base, RLS et identité des personnes.
- L'application est servie sur une **adresse publique en `https`, port 443**. Oto refuse une adresse
  interne, `http`, ou un autre port, et le contrôle se refait à chaque appel. Une préversion à
  adresse changeante ne convient pas : la `base_url` est fixée dans la définition.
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
| Un **exemple validé** par fonction, obligatoire | chaque schéma d'entrée porte au moins un exemple réaliste |
| Pagination par curseur ou numéro de page lu dans la réponse | `{ items, next_cursor }` sur toute liste |
| Aucune sortie en fichier (`output.file` refusé) | un document produit (PDF…) est rendu comme **lien signé** du stockage, court (minutes) |
| Aucune valeur secrète dans la définition | la clé vient du compte Oto, jamais d'une constante |
| Authentification V1 : `none`, `api_key`, `bearer`, `basic`, `oauth2_client_credentials` | une clé d'API de l'application, envoyée en `Authorization: Bearer` (ADR-003) |
| Les erreurs sont lues par statut | 400 (entrée), 401 (clé refusée), 403 (droit), 404, 409 (état métier), 422 (règle métier) ; corps `{ error: { code, message } }`, message lisible par un assistant |

Côté Oto, les fonctions sont servies sous l'espace de l'organisation : `custom_<produit>.<fonction>`
pour une lecture, `custom_<produit>_act.<fonction>` pour une écriture. Une écriture passe par la
validation habituelle de l'assistant. La classe (`read`, `write`) se déclare par fonction dans la
définition.

## La définition, générée et non écrite à la main

Écrite à la main, une définition diverge du code. Le starter la **génère** :

1. chaque route déclare son contrat : méthode, chemin, schéma Zod d'entrée et de sortie, exemple,
   classe `read` ou `write` ;
2. `pnpm oto:definition` assemble ces contrats en OpenAPI (Zod → JSON Schema), le passe à `fromOpenApi`
   de `@otomata_tech/connectors/custom-api`, complète `connector` (nom `custom_<produit>`, libellé,
   description, `base_url`, `auth`) et vérifie le tout par `validate` ;
3. le fichier produit (`oto/connector.json`) est commité. Un test échoue s'il n'est plus à jour avec
   les routes, comme la sortie de la fabrique de `connectors`.

L'équipe plateforme d'Oto enregistre ce fichier, d'abord en contrôle à blanc, puis pour de bon.
Chaque enregistrement crée une version, et l'on peut revenir à une précédente.

## Fichiers (à écrire)

| Source (starter) | Destination | Rôle |
|---|---|---|
| `api-keys-migration.sql` | `supabase/migrations/<horodatage>_api_keys.sql` | table des clés (ADR-003), RLS |
| `api-key.ts` | `src/lib/api/api-key.ts` | vérification d'une clé, acteur de l'appel |
| `api-route.ts` | `src/lib/api/route.ts` | l'adaptateur commun : clé, Zod, service, erreurs normalisées |
| `example-route.ts` | `src/app/api/v1/status/route.ts` | une route d'exemple, sur le service de `get-status` |
| `contract.ts` | `src/lib/api/contract.ts` | déclaration du contrat d'une route (méthode, chemin, schémas, exemple, classe) |
| `oto-definition.mjs` | `scripts/oto-definition.mjs` | génération de `oto/connector.json` |
| `api-keys-page.tsx` | `src/app/(app)/settings/api-keys/page.tsx` | créer, nommer, révoquer ses clés ; la clé ne se montre qu'une fois |
| `api-v1-test.ts` | `tests/unit/api-v1.test.ts` | clé refusée, entrée invalide, parité avec l'outil MCP, définition à jour |

Dépendance ajoutée : `@otomata_tech/connectors` (épinglé par tag GitHub, comme le font ses hôtes),
pour `fromOpenApi` et `validate` au seul moment de la génération.

## Sécurité

- **Clé** : générée par l'application, montrée une seule fois, gardée **hachée**, préfixe visible
  pour la reconnaître, révocable, avec sa date de dernier usage. Jamais dans un log ni dans une
  réponse.
- **Droits** : un appel par clé n'a jamais plus de droits que la personne qui l'a créée, dans son
  organisation, et la RLS reste la frontière (ADR-003). `service_role` reste interdit.
- **Fichiers** : un lien signé court, par appel, jamais un lien permanent.
- **Journal** : chaque appel par clé est attribué à la clé et à sa personne.
- **Entrées** : non fiables, comme un formulaire public. Zod partout ; l'appartenance à
  l'organisation est garantie par la RLS et par le service.

## Critères de fin de la story de setup

- [ ] Une clé créée à l'écran appelle `GET /api/v1/status` avec succès. Révoquée, elle reçoit 401.
- [ ] Une route refuse une entrée invalide en 400, avec le message du schéma.
- [ ] La même capacité répond pareil par l'outil MCP et par la route (test de parité).
- [ ] `pnpm oto:definition` produit une définition que `validate` accepte, et le test « à jour » passe.
- [ ] Le contrôle à blanc d'Oto (`save_private_connector`, premier temps) ne remonte aucun problème.
- [ ] Dans l'organisation Oto de test, une clé posée à l'écran Connecteurs fait répondre la fonction
  depuis un assistant.

## Points ouverts

1. **Comment un appel par clé agit sous les droits d'une personne sans `service_role`** :
   ADR-003 du template, « Clé d'API des appels machine » (proposé).
2. **Clé par personne ou clé d'organisation.** Une clé par personne (mode `byo_user` d'Oto) garde
   le journal nominatif. Une clé d'organisation (`byo_org`) est plus simple pour une petite équipe,
   mais agit sous une personne technique. Le starter prévoit les deux, la clé par personne par
   défaut.
