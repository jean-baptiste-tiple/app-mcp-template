// Adaptateur commun des routes `/api/v1` (starter connecteur privé Oto) : le troisième adaptateur
// d'une capacité, à côté de la Server Action et de l'outil MCP (mcp-patterns § 1). Il est fin :
// clé d'API → `safeParse` du schéma du contrat → service → JSON. Aucune règle métier ici.
// Erreurs lues par Oto à leur statut, corps `{ error: { code, message } }`, message lisible par un
// assistant, jamais un détail technique (noms de tables, `error.message` de Supabase).
import * as z from "zod/v4"

import { ApiKeyConfigError, authenticateApiKey, bearerOf, type ApiCaller } from "@/lib/api/api-key"
import type { ApiContract } from "@/lib/api/contract"

type ErrorCode = "invalid_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unprocessable" | "internal"

const STATUS: Record<ErrorCode, number> = {
  invalid_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  unprocessable: 422,
  internal: 500,
}

/**
 * Refus métier qu'un service lève pour qu'une route le serve à son statut : 403 (droit), 404,
 * 409 (état), 422 (règle). Le message est lu par un assistant : il dit quoi faire.
 */
export class ApiError extends Error {
  constructor(
    readonly code: Exclude<ErrorCode, "internal" | "unauthorized">,
    message: string
  ) {
    super(message)
  }
}

export function errorResponse(code: ErrorCode, message: string): Response {
  const headers: HeadersInit =
    code === "unauthorized" ? { "WWW-Authenticate": 'Bearer realm="api", error="invalid_token"' } : {}
  return Response.json({ error: { code, message } }, { status: STATUS[code], headers })
}

type RouteContext = { params: Promise<Record<string, string | string[] | undefined>> }

/** Les valeurs de query, converties d'après le type JSON Schema de chaque champ du contrat. */
function queryInput(url: URL, schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" })
  const properties = (json.properties ?? {}) as Record<string, { type?: string }>
  const input: Record<string, unknown> = {}
  for (const [name, raw] of url.searchParams) {
    const type = properties[name]?.type
    if (type === "boolean") input[name] = raw === "true" ? true : raw === "false" ? false : raw
    else if ((type === "number" || type === "integer") && raw.trim() !== "" && !Number.isNaN(Number(raw))) {
      input[name] = Number(raw)
    } else input[name] = raw
  }
  return input
}

async function rawInput(request: Request, contract: ApiContract, context?: RouteContext) {
  const params = context ? await context.params : {}
  if (contract.method === "GET" || contract.method === "DELETE") {
    return { ...queryInput(new URL(request.url), contract.input), ...params }
  }
  const body: unknown = await request.json()
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new SyntaxError("not an object")
  return { ...body, ...params }
}

/** Journal : chaque appel par clé est attribué à la clé et à sa personne (jamais la clé elle-même). */
function journal(caller: ApiCaller, contract: ApiContract, status: number) {
  console.info(
    `[api] ${contract.method} /api/v1${contract.path} ${status} key=${caller.keyPrefix} key_id=${caller.keyId} user=${caller.userId}`
  )
}

/**
 * Le handler Next d'une route `/api/v1`, depuis son contrat et l'appel de son service :
 * `export const GET = apiRoute(statusContract, (caller, input) => getStatus(caller, input))`.
 */
export function apiRoute<Input extends z.ZodType, Output extends z.ZodType>(
  contract: ApiContract<Input, Output>,
  run: (caller: ApiCaller, input: z.output<Input>) => Promise<z.input<Output>>
) {
  return async function handler(request: Request, context?: RouteContext): Promise<Response> {
    const key = bearerOf(request)
    if (!key) return errorResponse("unauthorized", "Missing API key: send it as Authorization: Bearer <key>.")
    let caller: ApiCaller | null
    try {
      caller = await authenticateApiKey(key)
    } catch (error) {
      console.error(`[api] key check failed: ${error instanceof ApiKeyConfigError ? error.message : "database"}`)
      return errorResponse("internal", "The service is unavailable. Retry later.")
    }
    if (!caller) return errorResponse("unauthorized", "This API key is unknown, revoked or expired: create a new one in the app settings.")

    let raw: Record<string, unknown>
    try {
      raw = await rawInput(request, contract, context)
    } catch {
      return errorResponse("invalid_request", "The body must be a JSON object.")
    }
    const parsed = contract.input.safeParse(raw)
    if (!parsed.success) return errorResponse("invalid_request", z.prettifyError(parsed.error))

    try {
      const result = await run(caller, parsed.data)
      journal(caller, contract, 200)
      return Response.json(result)
    } catch (error) {
      if (error instanceof ApiError) {
        journal(caller, contract, STATUS[error.code])
        return errorResponse(error.code, error.message)
      }
      journal(caller, contract, 500)
      console.error(`[api] ${contract.name} failed`, error instanceof Error ? error.name : "error")
      return errorResponse("internal", "The operation failed. Retry later; if it persists, contact the support.")
    }
  }
}
