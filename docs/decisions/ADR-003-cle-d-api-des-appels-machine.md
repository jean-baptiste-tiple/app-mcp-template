# ADR-003 — Clé d'API des appels machine (starter connecteur privé Oto)

| Champ | Valeur |
|-------|--------|
| **Date** | 2026-12-01 |
| **Statut** | Proposé |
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

## Recommandation

Option 1, avec quatre garde-fous :
- la clé de signature vit au coffre du serveur, jamais dans le code ni le client ;
- le jeton signé ne dure que le temps de l'appel (5 minutes au plus) et porte le rôle `authenticated`
  seul ;
- la clé d'API est relue en base à chaque appel (révocation immédiate), avec sa date de dernier usage ;
- un test vérifie qu'un appel par clé ne voit que l'organisation de sa personne.

À confirmer sur le projet Supabase réel : le mode de signature des jetons, et la durée minimale admise.

## Conséquences

- Une table `api_keys` (personne, organisation, préfixe, hachage, nom, création, dernier usage,
  révocation), en RLS : chacun ne voit et ne révoque que ses clés.
- Un écran « Clés d'API » dans les réglages.
- Le journal de l'application attribue un appel par clé à la clé et à sa personne.
