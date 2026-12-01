// @vitest-environment node
// Routes `/api/v1` du connecteur privé Oto (starter `oto-private-connector`) : clé refusée, entrée
// invalide, parité avec l'outil MCP (même service, même réponse), jeton signé, et définition Oto à
// jour. La base n'est pas jouée ici : `verify_api_key` est simulée ; la RLS et la fonction SQL ont
// leur test sur une base locale (`tests/integration/api-keys-db.test.ts`).
import { readFileSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"
import { Client, InMemoryTransport } from "@modelcontextprotocol/client"
import { McpServer } from "@modelcontextprotocol/server"
import { fromOpenApi, validate } from "@otomata_tech/connectors/custom-api"
import { decodeProtectedHeader, exportJWK, generateKeyPair, jwtVerify } from "jose"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod/v4"

import { generateApiKey, hashApiKey, signAccessToken } from "@/lib/api/api-key"
import { API_CONTRACTS, OTO_CONNECTOR } from "@/lib/api/contract"
import { getStatus } from "@/lib/services/status-service"
import { DEFINITION_PATH, buildDefinition, schemaCompiler, serialize } from "../../scripts/oto-definition.mjs"
import { initializeMcpServer, mcpServerOptions } from "@/mcp/server"
import { GET as getStatusRoute } from "@/app/api/v1/status/route"

// `verify_api_key` simulée : la ligne qu'elle rend pour une clé vivante, rien sinon.
const rpc = vi.hoisted(() => vi.fn())
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ rpc })),
}))

// Le même service, observé : la route et l'outil doivent l'appeler, lui et rien d'autre.
vi.mock("@/lib/services/status-service", async (original) => {
  const actual = await original<typeof import("@/lib/services/status-service")>()
  return { getStatus: vi.fn(actual.getStatus) }
})

// Valeurs de test, aucune n'est un vrai secret.
const TEST_JWT_SECRET = "test-only-jwt-secret-with-at-least-32-chars"
const LIVE_ROW = { key_id: "6f1c2b0e-5d4a-4c3b-9a8e-1f2d3c4b5a69", user_id: "0b7e4c1a-2d3f-4e5a-8b9c-7d6e5f4a3b21", prefix: "k3m9q2xa" }

function request(path: string, key?: string) {
  return new Request(`https://my-product.example.com/api/v1${path}`, {
    headers: key ? { authorization: `Bearer ${key}` } : {},
  })
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project-ref.supabase.co")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-for-tests")
  vi.stubEnv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
  vi.stubEnv("SUPABASE_JWT_SIGNING_KEY", "")
  rpc.mockReset()
  vi.mocked(getStatus).mockClear()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("API key", () => {
  it("should generate a key whose shape, prefix and hash match what is stored", () => {
    const material = generateApiKey()
    expect(material.key).toMatch(/^ak_[a-z0-9]{8}_[A-Za-z0-9_-]{43}$/)
    expect(material.key.startsWith(`ak_${material.prefix}_`)).toBe(true)
    expect(material.hash).toBe(hashApiKey(material.key))
    expect(material.hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it("should sign a 5-minute authenticated token for the person (HS256 secret)", async () => {
    const token = await signAccessToken(LIVE_ROW.user_id, LIVE_ROW.key_id)
    const { payload } = await jwtVerify(token, new TextEncoder().encode(TEST_JWT_SECRET), {
      issuer: "https://project-ref.supabase.co/auth/v1",
      audience: "authenticated",
    })
    expect(payload).toMatchObject({ sub: LIVE_ROW.user_id, role: "authenticated", api_key: LIVE_ROW.key_id })
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(300)
  })
})

describe("API key with an asymmetric signing key", () => {
  it("should sign with the imported private key and its kid (ES256, JWK as `supabase gen signing-key` writes it)", async () => {
    vi.resetModules()
    const { privateKey, publicKey } = await generateKeyPair("ES256", { extractable: true })
    // `key_ops: ["sign", "verify"]` : WebCrypto refuse « verify » sur une clé privée (vu en local).
    const jwk = { ...(await exportJWK(privateKey)), kid: "test-kid", alg: "ES256", use: "sig", key_ops: ["sign", "verify"], ext: true }
    vi.stubEnv("SUPABASE_JWT_SIGNING_KEY", JSON.stringify(jwk))
    const fresh = await import("@/lib/api/api-key")
    const token = await fresh.signAccessToken(LIVE_ROW.user_id, LIVE_ROW.key_id)
    expect(decodeProtectedHeader(token)).toMatchObject({ alg: "ES256", kid: "test-kid" })
    const { payload } = await jwtVerify(token, publicKey)
    expect(payload.sub).toBe(LIVE_ROW.user_id)
  })
})

describe("GET /api/v1/status", () => {
  it("should answer 401 with WWW-Authenticate when no key is sent", async () => {
    const response = await getStatusRoute(request("/status"))
    expect(response.status).toBe(401)
    expect(response.headers.get("www-authenticate")).toMatch(/^Bearer/)
    expect(await response.json()).toMatchObject({ error: { code: "unauthorized" } })
    expect(rpc).not.toHaveBeenCalled()
  })

  it("should answer 401 to a malformed key without asking the database", async () => {
    const response = await getStatusRoute(request("/status", "not-a-key"))
    expect(response.status).toBe(401)
    expect(rpc).not.toHaveBeenCalled()
  })

  it("should answer 401 to a revoked or expired key (the database returns no row)", async () => {
    rpc.mockResolvedValue({ data: [], error: null })
    const { key } = generateApiKey()
    const response = await getStatusRoute(request("/status", key))
    expect(response.status).toBe(401)
    expect(rpc).toHaveBeenCalledWith("verify_api_key", { p_key: key })
    expect(getStatus).not.toHaveBeenCalled()
  })

  it("should answer 500 without detail when the database fails", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST301", message: "relation api_keys ..." } })
    const response = await getStatusRoute(request("/status", generateApiKey().key))
    expect(response.status).toBe(500)
    expect(JSON.stringify(await response.json())).not.toContain("api_keys")
  })

  it("should refuse an invalid input with 400 and the schema message", async () => {
    rpc.mockResolvedValue({ data: [LIVE_ROW], error: null })
    const response = await getStatusRoute(request("/status?verbose=maybe", generateApiKey().key))
    expect(response.status).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe("invalid_request")
    expect(body.error.message).toContain("verbose")
    expect(getStatus).not.toHaveBeenCalled()
  })

  it("should call the service as the key's person and return its result", async () => {
    rpc.mockResolvedValue({ data: [LIVE_ROW], error: null })
    const response = await getStatusRoute(request("/status?verbose=true", generateApiKey().key))
    expect(response.status).toBe(200)
    expect(getStatus).toHaveBeenCalledWith(expect.objectContaining({ userId: LIVE_ROW.user_id }), { verbose: true })
    expect(await response.json()).toMatchObject({ status: "ok", components: [{ name: "database", status: "authenticated" }] })
  })
})

describe("parity between the route and the MCP tool", () => {
  it("should call the same service with the same input and return the same data", async () => {
    const server = new McpServer(mcpServerOptions.serverInfo, {
      capabilities: mcpServerOptions.capabilities,
      instructions: mcpServerOptions.instructions,
    })
    initializeMcpServer(server)
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: "test-client", version: "0.0.0" })
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

    const viaTool = await client.callTool({ name: "get_status", arguments: { verbose: false } })
    rpc.mockResolvedValue({ data: [LIVE_ROW], error: null })
    const viaRoute = await (await getStatusRoute(request("/status?verbose=false", generateApiKey().key))).json()

    expect(vi.mocked(getStatus).mock.calls.map(([, input]) => input)).toEqual([{ verbose: false }, { verbose: false }])
    expect(viaTool.structuredContent).toBeDefined()
    // structuredContent est typé `{}` par le SDK : copié en objet pour retirer `next_actions`, propre au MCP.
    const toolData: Record<string, unknown> = Object.assign({}, viaTool.structuredContent)
    delete toolData.next_actions
    expect(viaRoute).toEqual(toolData)
  })
})

/** Les chemins servis sous `src/app/api/v1/`, `[id]` écrit `{id}` comme dans un contrat. */
function servedPaths(dir = join(process.cwd(), "src/app/api/v1")): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith("route.ts"))
    .map((file) => `/${relative(dir, join(dir, file)).replace(/\\/g, "/").replace(/\/?route\.ts$/, "")}`)
    .map((path) => path.replace(/\[([^\]]+)\]/g, "{$1}"))
    .sort()
}

describe("Oto definition", () => {
  it("should declare a contract for every route of /api/v1, and no contract without a route", () => {
    expect([...new Set(API_CONTRACTS.map((c) => c.path))].sort()).toEqual(servedPaths())
  })

  it("should give each contract an example its input schema accepts", () => {
    for (const contract of API_CONTRACTS) expect(contract.input.safeParse(contract.example).success).toBe(true)
  })

  it("should match oto/connector.json (run pnpm oto:definition after changing a route)", async () => {
    const definition = buildDefinition({
      contracts: API_CONTRACTS,
      connector: OTO_CONNECTOR,
      customApi: { fromOpenApi, validate },
      compile: await schemaCompiler(),
      toJSONSchema: z.toJSONSchema,
    })
    expect(readFileSync(DEFINITION_PATH, "utf8")).toBe(serialize(definition))
  })
})
