-- Migration : api_keys (starter connecteur privé Oto, ADR-003)
-- Description : clés d'API des appels machine. Une clé appartient à une personne et n'a jamais
-- plus de droits qu'elle : l'application signe, pour chaque appel, un jeton court à son nom, et la
-- RLS reste la frontière. La clé n'est gardée que hachée (SHA-256) ; son préfixe reste visible.

-- 1. Table
CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  prefix text NOT NULL CHECK (prefix ~ '^[a-z0-9]{8}$'),
  key_hash text NOT NULL UNIQUE CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz
);

-- 2. Index (key_hash : index de sa contrainte UNIQUE, lu à chaque appel). La liste de l'écran filtre
-- par personne et trie par date de création (`listApiKeys`) : un seul index composé sert les deux.
CREATE INDEX idx_api_keys_user_created_at ON public.api_keys(user_id, created_at DESC);

-- 3. RLS : chacun ne voit, ne crée et ne révoque que ses clés. Aucune suppression : une clé
-- révoquée reste, pour le journal.
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS api_keys_select_own ON public.api_keys;
CREATE POLICY api_keys_select_own ON public.api_keys
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS api_keys_insert_own ON public.api_keys;
CREATE POLICY api_keys_insert_own ON public.api_keys
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id AND revoked_at IS NULL);

-- Une clé révoquée ne se modifie plus : USING exclut les révoquées, donc aucune « dé-révocation ».
DROP POLICY IF EXISTS api_keys_update_own ON public.api_keys;
CREATE POLICY api_keys_update_own ON public.api_keys
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id AND revoked_at IS NULL)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Privilèges par colonne : le hachage ne se relit pas, seuls le nom et la révocation se modifient.
REVOKE ALL ON public.api_keys FROM anon, authenticated;
GRANT SELECT (id, user_id, name, prefix, created_at, last_used_at, expires_at, revoked_at)
  ON public.api_keys TO authenticated;
GRANT INSERT (user_id, name, prefix, key_hash, expires_at) ON public.api_keys TO authenticated;
GRANT UPDATE (name, revoked_at) ON public.api_keys TO authenticated;

-- 4. Vérification d'une clé, appelée par la route avant toute session (rôle `anon`).
-- SECURITY DEFINER : avant la vérification, personne n'est connu, la RLS ne peut rien exprimer.
-- Le paramètre EST le secret (256 bits d'aléa) : la fonction ne rend une personne qu'à qui
-- possède une clé vivante, c'est son contrôle d'accès. Elle reçoit la clé entière et la hache
-- elle-même : un hachage volé (sauvegarde, export) ne sert à rien. Révocation et expiration
-- sont relues à chaque appel ; la date de dernier usage est posée au passage.
CREATE OR REPLACE FUNCTION public.verify_api_key(p_key text)
RETURNS TABLE (key_id uuid, user_id uuid, prefix text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.api_keys AS k
     SET last_used_at = now()
   WHERE char_length(p_key) <= 128
     AND k.key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
     AND k.revoked_at IS NULL
     AND (k.expires_at IS NULL OR k.expires_at > now())
  RETURNING k.id, k.user_id, k.prefix;
$$;

REVOKE EXECUTE ON FUNCTION public.verify_api_key(text) FROM public;
GRANT EXECUTE ON FUNCTION public.verify_api_key(text) TO anon, authenticated;

-- ROLLBACK:
-- DROP FUNCTION IF EXISTS public.verify_api_key(text);
-- DROP TABLE IF EXISTS public.api_keys;
