// Clés d'API des appels machine (starter connecteur privé Oto, ADR-003). Toujours sous le client
// de la personne : la RLS de `api_keys` garantit qu'elle ne lit, ne crée et ne révoque que ses clés.
import type { SupabaseClient } from "@supabase/supabase-js"

import { generateApiKey } from "@/lib/api/api-key"
import {
  apiKeySummarySchema,
  type ApiKeySummary,
  type CreateApiKeyInput,
  type RevokeApiKeyInput,
} from "@/lib/schemas/api-keys"

const SUMMARY_COLUMNS = "id, name, prefix, created_at, last_used_at, expires_at, revoked_at"

export type ApiKeysResult<T> = { data: T; error?: never } | { data?: never; error: "database" | "not_found" }

export async function listApiKeys(supabase: SupabaseClient): Promise<ApiKeysResult<ApiKeySummary[]>> {
  const { data, error } = await supabase
    .from("api_keys")
    .select(SUMMARY_COLUMNS)
    .order("created_at", { ascending: false })
  if (error) return { error: "database" }
  return { data: apiKeySummarySchema.array().parse(data ?? []) }
}

/** Crée une clé et la rend entière, une seule fois : seuls son préfixe et son hachage sont gardés. */
export async function createApiKey(
  supabase: SupabaseClient,
  userId: string,
  input: CreateApiKeyInput
): Promise<ApiKeysResult<{ id: string; name: string; key: string }>> {
  const material = generateApiKey()
  const { data, error } = await supabase
    .from("api_keys")
    .insert({ user_id: userId, name: input.name, prefix: material.prefix, key_hash: material.hash })
    .select("id")
    .single()
  if (error || !data) return { error: "database" }
  return { data: { id: data.id, name: input.name, key: material.key } }
}

/** Révoque une clé : refusée dès l'appel suivant. Une clé d'un tiers ou déjà révoquée : `not_found`. */
export async function revokeApiKey(
  supabase: SupabaseClient,
  input: RevokeApiKeyInput
): Promise<ApiKeysResult<{ id: string }>> {
  const { data, error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", input.id)
    .is("revoked_at", null)
    .select("id")
  if (error) return { error: "database" }
  // Un UPDATE refusé par la RLS ne lève rien : 0 ligne (api-patterns § Bulk Operations).
  if (!data || data.length === 0) return { error: "not_found" }
  return { data: { id: input.id } }
}
