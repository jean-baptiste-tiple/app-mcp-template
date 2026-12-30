---
paths:
  - "supabase/migrations/**"
  - "supabase/seed.sql"
  - "src/types/database.ts"
optionnel: "supabase/migrations"
---

# Base de données

## Nommage

Tables au pluriel et colonnes en `snake_case`, clé `id uuid DEFAULT gen_random_uuid()`, clé étrangère
`<singulier>_id`, index `idx_<table>_<colonnes>`, policy `<table>_<opération>_<qui>`. Montants en centimes
(`integer`), dates en `timestamptz`.

## Migrations

`pnpm db:migrate <description>`. Ordre du fichier : table, index, RLS et policies, trigger `updated_at`
(extension `moddatetime` : `create extension if not exists moddatetime schema extensions`, puis
`extensions.moddatetime(updated_at)`, pas une fonction maison), rollback en commentaire.

- **Une migration n'est jamais rejouée.** `IF NOT EXISTS` y est interdit sur `CREATE TABLE`, `ADD COLUMN` et
  `CREATE TYPE` : il laisse passer un objet de forme différente. Admis sur `CREATE INDEX` et
  `CREATE EXTENSION`, comme `DROP … IF EXISTS` partout. **Vérifiable :**
  `grep -nE "(CREATE TABLE|ADD COLUMN|CREATE TYPE) IF NOT EXISTS" supabase/migrations/*.sql` ne rend rien.
- `CREATE POLICY` et `CREATE TRIGGER` n'ont pas d'`IF NOT EXISTS` : les précéder d'un `DROP … IF EXISTS`.
- **Bloc `-- ROLLBACK:` dans le fichier**, instructions en ordre inverse. **Vérifiable :**
  `grep -Lis -- "-- rollback" supabase/migrations/*.sql` ne rend rien.
- **Changement qui détruit des données en deux déploiements** (`DROP TABLE`, `DROP COLUMN`, `ALTER … TYPE`,
  `SET NOT NULL`, `RENAME`) : ajouter et recopier d'abord, retirer ensuite. Remplacer un index, une policy ou
  une fonction tient dans une seule migration.
- Une migration vient avec une entrée de `supabase/seed.sql` ou un test qui lit ou écrit la table.
- Une valeur d'`ENUM` s'ajoute, elle ne se retire jamais : une liste qui bougera est une table ou un `CHECK`.

## Index

Dans la même migration : toute colonne `*_id` (PostgreSQL n'indexe **pas** les clés étrangères), toute
colonne filtrée ou triée par une requête du diff, le curseur de pagination `(colonne, id)`. Pas d'index sur
un booléen seul ni sur une petite table figée.

## Règles SECURITY DEFINER

La fonction s'exécute avec les droits de son propriétaire, la RLS ne s'applique plus : c'est une API
publique. Elle est réservée à ce que la RLS ne sait pas exprimer, et porte les trois :

- `SET search_path = ''`, tables écrites `public.<table>` ;
- `(SELECT auth.uid())` vérifié contre **chaque** paramètre qui désigne une ressource ;
- `REVOKE EXECUTE … FROM public`, puis `GRANT` au rôle voulu.

**Vérifiable :** un `SECURITY DEFINER` sans les trois est un défaut HAUTE. Deux lignes modifiées ensemble se
verrouillent dans l'ordre de leur `id` (`ORDER BY id FOR UPDATE`), sinon deux appels croisés se bloquent.

**Exception : appel avant toute session, dont le paramètre est le secret** (`verify_api_key` du starter
`oto-private-connector`). Admise seulement si le commentaire nomme le secret et son entropie (128 bits au
moins), si la fonction ne compare que son hachage et borne sa longueur, si elle ne prend aucun autre
paramètre désignant une ressource, et si `search_path`, `REVOKE` et `GRANT` restent là.

## Suppression douce

`deleted_at` et une policy de lecture qui l'exclut. Un index ou une contrainte `UNIQUE` devient partiel
(`WHERE deleted_at IS NULL`).

## Données de développement

`supabase/seed.sql`, identifiants fixes, jamais une donnée réelle.
