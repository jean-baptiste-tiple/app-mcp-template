// Contrat des routes `/api/v1` (starter connecteur privé Oto) : ce que chaque route déclare, et
// ce dont `pnpm oto:definition` tire la définition du connecteur (`oto/connector.json`). Une route
// ne s'écrit pas sans son contrat ici : le test « à jour » de `tests/unit/api-v1.test.ts` refuse
// une route de `src/app/api/v1/` absente de `API_CONTRACTS`, et une définition non régénérée.
// Le même schéma Zod que l'action et l'outil MCP (mcp-patterns § 1) : la route ne le recopie pas.
import type * as z from "zod/v4"

import { getStatusInputSchema, statusResultSchema } from "@/lib/schemas/status"

/** Identité du connecteur chez Oto. PERSONNALISER à la story de setup (TODO(S01)). */
export const OTO_CONNECTOR = {
  // `custom_<produit>` : préfixe réservé du profil Custom API ; Oto sert les fonctions sous ce nom
  // (`custom_<produit>.<fonction>` en lecture, `custom_<produit>_act.<fonction>` en écriture).
  name: "custom_my_product",
  label: "My product",
  description: "Operations of My product, called by the assistants of the organization.",
  // Adresse publique fixe, https, port 443, sans query : la préversion n'y a pas sa place.
  baseUrl: "https://my-product.example.com/api/v1",
} as const

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

/**
 * Le contrat d'une route : méthode, chemin relatif à `/api/v1` (paramètres de chemin en `{nom}`),
 * schémas d'entrée et de sortie, exemple validé (exigé par Oto pour chaque fonction) et classe.
 * `name` est le nom de la fonction chez Oto : `snake_case`, stable à jamais (un contrat qui change
 * de forme prend un nouveau nom, comme un outil MCP, mcp-patterns § 10).
 */
export interface ApiContract<Input extends z.ZodType = z.ZodType, Output extends z.ZodType = z.ZodType> {
  name: string
  method: HttpMethod
  path: `/${string}`
  summary: string
  description: string
  class: "read" | "write"
  input: Input
  output: Output
  example: z.input<Input>
}

/** Identité : sert à inférer les types d'un contrat sans les répéter. */
export function defineContract<Input extends z.ZodType, Output extends z.ZodType>(
  contract: ApiContract<Input, Output>
): ApiContract<Input, Output> {
  return contract
}

export const statusContract = defineContract({
  name: "get_status",
  method: "GET",
  path: "/status",
  summary: "Returns the product's health status and version.",
  description:
    "Use this to check that the connection works, or which version is deployed. Do not use for business data.",
  class: "read",
  input: getStatusInputSchema,
  output: statusResultSchema,
  example: { verbose: true },
})

/** Toutes les routes exposées à Oto, dans l'ordre de la définition. Ajouter chaque contrat ici. */
export const API_CONTRACTS: readonly ApiContract[] = [statusContract]
