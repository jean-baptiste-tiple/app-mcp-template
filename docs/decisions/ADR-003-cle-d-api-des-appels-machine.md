# ADR-003 — Clé d'API des appels machine (starter connecteur privé Oto)

| Champ | Valeur |
|-------|--------|
| **Date** | 2026-12-01 |
| **Statut** | Accepté (JB, 2026-12-02) |
| **Décideur(s)** | JB |

## Contexte

Le template ne connaît qu'une identité : une personne connectée par Supabase (écrans, Server Actions)
ou par OAuth 2.1 (canal MCP). Son jeton fait appliquer la RLS, et `service_role` est interdit dans les
adaptateurs (`mcp-patterns.md`).

Le starter `oto-private-connector` fait appeler l'application par une instance Oto, au nom d'une
personne d'une organisation, avec une **clé d'API** posée sur un compte Oto. Les authentifications
qu'Oto admet pour un connecteur privé sont `none`, `api_key`, `bearer`, `basic` et
`oauth2_client_credentials` : pas d'OAuth par personne. L'application doit donc reconnaître une
clé, retrouver la personne et l'organisation qu'elle représente, et agir avec leurs droits, sans
`service_role`.

## Options

1. **Jeton court signé par l'application.** La route vérifie la clé (hachage en table), puis signe
   pour la personne un jeton Supabase de quelques minutes, avec la clé de signature du projet. Le
   service reçoit un client Supabase à ce jeton : la RLS s'applique exactement comme à l'écran.
   - Pour : RLS inchangée ; services inchangés ; même code que pour une personne connectée.
   - Contre : la clé de signature des jetons est dans l'environnement du serveur. Volée, elle permet
     de se faire passer pour n'importe qui, comme `service_role`. Elle dépend aussi du mode de
     signature du projet Supabase (secret partagé ou clés asymétriques).
2. **Fonctions SQL `security definer` gardées par la clé.** Chaque opération exposée passe par une
   fonction SQL qui vérifie le hachage de la clé, puis n'agit que dans l'organisation de sa personne.
   - Pour : aucun secret de signature côté application.
   - Contre : la logique des services se recopie en SQL, ou les services se coupent en deux. Une
     seconde frontière de droits à tenir à côté de la RLS.
3. **Une personne technique par organisation.** Un compte Supabase réel, connecté par l'application
   avec son propre mot de passe gardé au coffre ; la clé d'API n'est qu'un alias vers lui.
   - Pour : RLS inchangée, aucune signature à la main.
   - Contre : journal non nominatif (« le robot » au lieu de la personne) ; un compte de plus à tenir
     par organisation ; pas de clé par personne.

## Décision

Option 1 (JB, 2026-12-02), avec quatre garde-fous :
- la clé de signature vit au coffre du serveur, jamais dans le code ni le client ;
- le jeton signé ne dure que le temps de l'appel (5 minutes au plus) et porte le rôle `authenticated`
  seul ;
- la clé d'API est relue en base à chaque appel (révocation immédiate), avec sa date de dernier usage ;
- un test vérifie qu'un appel par clé ne voit que l'organisation de sa personne.

Les 5 minutes sont la durée du jeton, pas celle du travail : un jeton neuf est signé à **chaque
appel**, sans rien à renouveler ni à reconnecter. Une session d'une heure enchaîne autant de jetons
que d'appels ; seule une opération unique de plus de 5 minutes serait coupée.

Deux autres choix de JB du même jour :
- **une clé par personne** (mode `byo_user` d'Oto), jamais une clé d'organisation : le journal dit
  qui a agi, et un départ ne coupe que la clé de la personne ;
- **clé sans échéance** : elle vaut jusqu'à sa révocation à l'écran, qui ne propose pas de durée.

À confirmer sur le projet Supabase réel : le mode de signature des jetons.

## Mise en œuvre dans le starter

Le starter `oto-private-connector` applique l'option 1, avec ses quatre garde-fous. Tout le choix tient dans `src/lib/api/api-key.ts` et la
fonction SQL `verify_api_key` ; passer à l'option 2 ou 3 ne change ni l'adaptateur des routes ni
les services.

- **Vérification de la clé** : avant elle, personne n'est connu, la RLS ne peut rien exprimer. Une
  seule fonction `SECURITY DEFINER`, `verify_api_key(p_key)`, appelable par `anon`, reçoit la clé
  entière, la hache elle-même (un hachage volé ne sert à rien), relit révocation et expiration et
  pose la date de dernier usage. C'est le seul point où l'option 1 emprunte à l'option 2 ; les
  opérations, elles, passent par les services sous la RLS.
- **Jeton** : 5 minutes, `role` et `aud` `authenticated`, `sub` la personne, `iss`
  `<projet>/auth/v1`, claim `api_key` (l'id de la clé, pour le journal). Client Supabase par
  l'option `accessToken` de `supabase-js`.
- **Deux modes de signature, choisis par la variable posée** : `SUPABASE_JWT_SIGNING_KEY` (JWK
  privée ES256 ou RS256 et son `kid`) ou `SUPABASE_JWT_SECRET` (HS256).

Vérifié dans la documentation Supabase le 2026-12-01 :
- <https://supabase.com/docs/guides/auth/signing-keys> : deux régimes, le secret partagé historique
  (HS256, « no longer recommended ») et les clés de signature (ES256, RS256, ou un secret HS256) ;
  une clé peut être créée « by importing a private key » ; le `kid` de l'en-tête doit être celui
  de la clé, la charge porter `role` et `exp` ; une clé en attente (« standby ») ne sert pas à
  signer, seules les clés courante ou précédemment utilisées sont acceptées ; la clé privée d'une
  clé générée par Supabase ne s'extrait pas ; le secret historique s'extrait et ne se supprime pas,
  le révoquer coupe `anon` et `service_role` historiques.
- <https://supabase.com/docs/guides/auth/jwts> : un jeton qu'on émet soi-même se passe au client par
  `accessToken` ; mise en garde « If you mint your own JWTs using a key you've imported, the
  verification may fail ».

Conséquence : un projet en clés asymétriques générées par Supabase ne peut pas signer ; il doit
importer sa propre clé et la mettre en usage (rotation), un geste coûteux à défaire. Éprouvé en
local (CLI Supabase 3.5.0) dans les deux modes : HS256 (secret local) et ES256 (clé de
`supabase gen signing-key`, posée par `signing_keys_path`) ; le jeton est accepté par l'API de
données et la RLS de la personne s'applique. Piège trouvé : la JWK écrite par la CLI porte
`key_ops: ["sign", "verify"]`, que WebCrypto refuse sur une clé privée ; `api-key.ts` n'importe
que la matière de la clé (test unitaire dédié).

## Conséquences

- Une table `api_keys` (personne, organisation, préfixe, hachage, nom, création, dernier usage,
  révocation), en RLS : chacun ne voit et ne révoque que ses clés.
- Un écran « Clés d'API » dans les réglages.
- Le journal de l'application attribue un appel par clé à la clé et à sa personne.
