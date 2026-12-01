"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createApiKeySchema, revokeApiKeySchema } from "@/lib/schemas/api-keys"
import { createApiKey, revokeApiKey } from "@/lib/services/api-keys-service"
import { createClient } from "@/lib/supabase/server"

const API_KEYS_PATH = "/settings/api-keys"
const GENERIC_ERROR = "La clé n'a pas pu être enregistrée. Réessayez."

export type ApiKeyActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "created"; name: string; key: string }

/** Crée une clé et la rend une seule fois : l'écran la montre, puis elle n'existe plus qu'hachée. */
export async function createApiKeyAction(
  _previous: ApiKeyActionState,
  formData: FormData
): Promise<ApiKeyActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(API_KEYS_PATH)}`)

  const parsed = createApiKeySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? GENERIC_ERROR }

  const result = await createApiKey(supabase, user.id, parsed.data)
  if (result.error) return { status: "error", message: GENERIC_ERROR }

  revalidatePath(API_KEYS_PATH)
  return { status: "created", name: result.data.name, key: result.data.key }
}

export async function revokeApiKeyAction(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(API_KEYS_PATH)}`)

  const parsed = revokeApiKeySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: "Clé introuvable." }

  const result = await revokeApiKey(supabase, parsed.data)
  if (result.error === "not_found") return { error: "Clé introuvable ou déjà révoquée." }
  if (result.error) return { error: "La clé n'a pas pu être révoquée. Réessayez." }

  revalidatePath(API_KEYS_PATH)
  return {}
}
