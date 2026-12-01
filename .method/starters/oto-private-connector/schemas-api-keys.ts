// Clés d'API (starter connecteur privé Oto) : un schéma partagé par le formulaire et l'action.
import * as z from "zod/v4"

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Donnez un nom à la clé, par exemple l'outil qui l'utilisera.")
    .max(80, "80 caractères au plus.")
    .describe("Name that tells what the key is for, e.g. 'Oto'."),
})

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>

export const revokeApiKeySchema = z.object({
  id: z.uuid().describe("Id of the key to revoke."),
})

export type RevokeApiKeyInput = z.infer<typeof revokeApiKeySchema>

/** Une clé telle que l'écran la lit : jamais la clé ni son hachage. */
export const apiKeySummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  prefix: z.string(),
  created_at: z.string(),
  last_used_at: z.string().nullable(),
  expires_at: z.string().nullable(),
  revoked_at: z.string().nullable(),
})

export type ApiKeySummary = z.infer<typeof apiKeySummarySchema>
