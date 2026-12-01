// @vitest-environment node
// Clés d'API sur une vraie base Supabase LOCALE (starter connecteur privé Oto, ADR-003) : RLS de
// `api_keys`, `verify_api_key` (révoquée, expirée), jeton signé accepté par l'API de données, et
// un appel par clé qui ne voit que les données de sa personne. Ne tourne que si
// `API_KEYS_DB_TEST=1` et l'environnement de `supabase start` sont posés ; sauté sinon (CI, verify).
// Jamais contre un projet distant : l'adresse doit être locale.
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { beforeAll, describe, expect, it } from "vitest"

import { generateApiKey } from "@/lib/api/api-key"
import { createApiKey, listApiKeys, revokeApiKey } from "@/lib/services/api-keys-service"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
const enabled = process.env.API_KEYS_DB_TEST === "1" && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)

async function signIn(email: string): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const password = "Local-test-password-1"
  const signUp = await client.auth.signUp({ email, password })
  if (signUp.error && !/registered/i.test(signUp.error.message)) throw signUp.error
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error || !data.user) throw error ?? new Error("no user")
  return { client, userId: data.user.id }
}

describe.skipIf(!enabled)("api_keys on a local Supabase", () => {
  let camille: { client: SupabaseClient; userId: string }
  let theo: { client: SupabaseClient; userId: string }
  const run = Date.now()

  beforeAll(async () => {
    camille = await signIn(`camille.roux.${run}@exemple.test`)
    theo = await signIn(`theo.marchand.${run}@exemple.test`)
  })

  it("should hash a key in SQL exactly like the application does", async () => {
    const created = await createApiKey(camille.client, camille.userId, { name: "Oto" })
    expect(created.error).toBeUndefined()
    const { authenticateApiKey } = await import("@/lib/api/api-key")
    const caller = await authenticateApiKey(created.data!.key)
    expect(caller?.userId).toBe(camille.userId)
  })

  it("should let each person see only their own keys, never the hash", async () => {
    await createApiKey(theo.client, theo.userId, { name: "Script de facturation" })
    const mine = await listApiKeys(camille.client)
    expect(mine.data?.every((k) => !("key_hash" in k))).toBe(true)
    const all = await camille.client.from("api_keys").select("user_id")
    expect(all.error).toBeNull()
    expect(new Set(all.data?.map((r) => r.user_id))).toEqual(new Set([camille.userId]))
    const hash = await camille.client.from("api_keys").select("key_hash")
    expect(hash.error?.code).toBe("42501")
  })

  it("should refuse to create a key for someone else", async () => {
    const material = generateApiKey()
    const { error } = await camille.client
      .from("api_keys")
      .insert({ user_id: theo.userId, name: "Usurpée", prefix: material.prefix, key_hash: material.hash })
    expect(error?.code).toBe("42501")
  })

  it("should not let a person revoke someone else's key", async () => {
    const theirs = await listApiKeys(theo.client)
    const result = await revokeApiKey(camille.client, { id: theirs.data![0].id })
    expect(result.error).toBe("not_found")
  })

  it("should refuse a revoked key at the next call, and never un-revoke it", async () => {
    const created = await createApiKey(camille.client, camille.userId, { name: "À révoquer" })
    const { authenticateApiKey } = await import("@/lib/api/api-key")
    expect(await authenticateApiKey(created.data!.key)).not.toBeNull()
    expect((await revokeApiKey(camille.client, { id: created.data!.id })).data).toBeDefined()
    expect(await authenticateApiKey(created.data!.key)).toBeNull()
    const back = await camille.client.from("api_keys").update({ revoked_at: null }).eq("id", created.data!.id).select("id")
    expect(back.data ?? []).toHaveLength(0)
  })

  it("should refuse an expired key", async () => {
    const material = generateApiKey()
    const { error } = await camille.client.from("api_keys").insert({
      user_id: camille.userId,
      name: "Expirée",
      prefix: material.prefix,
      key_hash: material.hash,
      expires_at: new Date(Date.now() - 60_000).toISOString(),
    })
    expect(error).toBeNull()
    const { authenticateApiKey } = await import("@/lib/api/api-key")
    expect(await authenticateApiKey(material.key)).toBeNull()
  })

  it("should record the last use of a key", async () => {
    const created = await createApiKey(camille.client, camille.userId, { name: "Suivie" })
    const { authenticateApiKey } = await import("@/lib/api/api-key")
    await authenticateApiKey(created.data!.key)
    const row = await camille.client.from("api_keys").select("last_used_at").eq("id", created.data!.id).single()
    expect(row.data?.last_used_at).not.toBeNull()
  })

  it("should act under the key's person only: the signed token passes the Data API and RLS applies", async () => {
    const created = await createApiKey(theo.client, theo.userId, { name: "Oto" })
    const { authenticateApiKey } = await import("@/lib/api/api-key")
    const caller = await authenticateApiKey(created.data!.key)
    expect(caller?.userId).toBe(theo.userId)
    const seen = await caller!.supabase.from("api_keys").select("user_id")
    expect(seen.error).toBeNull()
    expect(seen.data!.length).toBeGreaterThan(0)
    expect(new Set(seen.data!.map((r) => r.user_id))).toEqual(new Set([theo.userId]))
  })

  it("should refuse the anonymous role any direct read of the table", async () => {
    const anon = createClient(url, anonKey, { auth: { persistSession: false } })
    const { data, error } = await anon.from("api_keys").select("id")
    expect(error?.code === "42501" || (data ?? []).length === 0).toBe(true)
  })
})
