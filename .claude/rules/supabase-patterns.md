---
paths:
  - "supabase/**"
  - "src/lib/supabase/**"
  - "src/lib/services/**"
  - "src/lib/actions/**"
  - "src/hooks/*{realtime,subscription,presence}*"
optionnel: "src/lib/supabase"
---

# Supabase

S'applique quand le starter `supabase-auth` est installé (`src/lib/supabase/` présent).

## Clients

- **Serveur** (`server.ts`) : lectures et mutations, au nom de l'utilisateur, RLS active.
- **Navigateur** (`client.ts`) : temps réel et écoute de session. Aucune mutation.
- **`service_role`** : contourne la RLS, ADR obligatoire.

## RLS

- Activée sur toute table, avec ses policies, dans la même migration.
- `USING` filtre les lignes visibles, `WITH CHECK` valide la ligne écrite. **Toute policy `FOR UPDATE` a les
  deux** : sinon un utilisateur donne sa ligne à un autre.
- `(SELECT auth.uid())` plutôt que `auth.uid()` : évalué une fois par requête, pas par ligne.
- Organisation et rôle se lisent dans la table des membres, jamais dans un claim du jeton.
- **Toute policy se prouve avec deux comptes** : B ne lit pas la ligne de A, et ne l'écrit pas. Les tests unitaires
  simulent la base, ils ne le verront pas. Le rapport dit comment c'est vérifié.
- Un refus de la RLS est silencieux : `api-patterns.md § Bulk Operations`.

## Error Handling

Toute réponse déstructure `error` et le traite. Le message rendu vient de `handleSupabaseError(error)`
(`src/lib/supabase/errors.ts`, fourni par le starter), jamais de `error.message`. `PGRST116` : zéro **ou
plusieurs** lignes avec `.single()`. `PGRST301` : session expirée. `PGRST202` et `PGRST204` : base en retard sur
le code.

## Requêtes

- Une jointure (`.select("*, order_items(*)")`), jamais une requête dans une boucle.
- Pas de transaction dans le SDK : une opération qui doit tout faire ou rien est une fonction PostgreSQL
  appelée par `rpc`.
- **`SECURITY INVOKER` par défaut**, sans paramètre `p_user_id` : l'identité vient du jeton. Le reste :
  `database-patterns.md § Règles SECURITY DEFINER`.

## Supabase Storage

- Policies sur le premier dossier du chemin : `(storage.foldername(name))[1] = (SELECT auth.uid())::text`.
  `bucket_id = '…'` seul rend le bucket lisible par tous, `anon` compris.
- `upsert: true` fait un `UPDATE` : sans policy `FOR UPDATE`, le second envoi répond 403.
- Plus de 1 Mo : `createSignedUploadUrl` (`uploads-patterns.md`).

## Temps réel

- `channel()` se crée dans un `useEffect`, nommé d'après la ressource, et `removeChannel` est son nettoyage.
- Toujours un `filter` : sans lui, on écoute toute la table.
- La présence se perd à la reconnexion : jamais la source d'une donnée métier.
