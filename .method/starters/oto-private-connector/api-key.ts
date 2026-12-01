// Clé d'API des appels machine (starter connecteur privé Oto, ADR-003, option 1 en hypothèse) :
// la clé est relue en base à chaque appel, puis l'application signe pour sa personne un jeton
// Supabase de 5 minutes, rôle `authenticated`. Le service reçoit un client à ce jeton : la RLS
// s'applique comme à l'écran, `service_role` n'est jamais utilisé.
//
// Tout ce qui tient au choix de l'option vit ICI : passer à une autre option d'ADR-003 ne change
// que ce fichier (et la fonction SQL `verify_api_key`), jamais l'adaptateur ni les services.
import { createHash, randomBytes } from "node:crypto"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { SignJWT, importJWK, type JWK } from "jose"

/** Durée du jeton signé : le temps de l'appel (ADR-003, 5 minutes au plus). */
const TOKEN_TTL_SECONDS = 300

/** `ak_<préfixe visible, 8 caractères>_<secret, 43 caractères>` : 256 bits d'aléa. */
const KEY_SHAPE = /^ak_([a-z0-9]{8})_([A-Za-z0-9_-]{43})$/

export interface ApiKeyMaterial {
  /** La clé entière : montrée une seule fois, jamais gardée. */
  key: string
  /** Ce qui reste visible à l'écran pour la reconnaître. */
  prefix: string
  /** SHA-256 hexadécimal de la clé, seule forme gardée en base. */
  hash: string
}

/** L'appelant d'une route `/api/v1` : sa personne, sa clé, et un client Supabase sous ses droits. */
export interface ApiCaller {
  userId: string
  keyId: string
  keyPrefix: string
  supabase: SupabaseClient
}

/** Une configuration absente ou fausse : l'adaptateur répond 500 sans rien dire de plus. */
export class ApiKeyConfigError extends Error {}

/**
 * Hachage d'une clé. Doit rester identique à celui de `verify_api_key`
 * (`encode(sha256(convert_to(p_key, 'UTF8')), 'hex')`) : le test de base le vérifie.
 */
export function hashApiKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex")
}

export function generateApiKey(): ApiKeyMaterial {
  const prefix = randomBytes(5).toString("hex").slice(0, 8)
  const key = `ak_${prefix}_${randomBytes(32).toString("base64url")}`
  return { key, prefix, hash: hashApiKey(key) }
}

/** La clé portée par `Authorization: Bearer <clé>`, ou `null`. */
export function bearerOf(request: Request): string | null {
  const header = request.headers.get("authorization") ?? ""
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim())
  return match ? match[1] : null
}

function supabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) throw new ApiKeyConfigError("NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY missing")
  return { url, anonKey }
}

type SigningKey = { key: CryptoKey | Uint8Array; alg: string; kid?: string }
let signingKey: Promise<SigningKey> | null = null

/**
 * La clé de signature des jetons, lue au coffre du serveur (jamais `NEXT_PUBLIC_`) :
 * - `SUPABASE_JWT_SIGNING_KEY` : clé privée JWK (ES256 ou RS256, avec son `kid`) importée dans le
 *   projet Supabase et en usage (« current » ou « previously used », pas « standby » ni révoquée) ;
 * - sinon `SUPABASE_JWT_SECRET` : le secret partagé HS256 (projet au secret historique, ou
 *   Supabase local).
 */
function loadSigningKey(): Promise<SigningKey> {
  const jwk = process.env.SUPABASE_JWT_SIGNING_KEY
  if (jwk) {
    return (async () => {
      let parsed: JWK
      try {
        // Le contenu d'une variable d'environnement : JSON.parse rend `unknown`, forme vérifiée juste après.
        parsed = JSON.parse(jwk) as JWK
      } catch {
        throw new ApiKeyConfigError("SUPABASE_JWT_SIGNING_KEY is not a JSON JWK")
      }
      if (!parsed.d || !parsed.kid || (parsed.alg !== "ES256" && parsed.alg !== "RS256")) {
        throw new ApiKeyConfigError("SUPABASE_JWT_SIGNING_KEY must be a private ES256 or RS256 JWK with its kid")
      }
      // `supabase gen signing-key` écrit `key_ops: ["sign", "verify"]` : WebCrypto refuse « verify »
      // sur une clé privée. Seule la matière de la clé est importée.
      const material: JWK = { ...parsed }
      delete material.key_ops
      delete material.use
      delete material.ext
      const key = await importJWK(material, parsed.alg)
      // importJWK rend une clé asymétrique pour une JWK EC ou RSA : jamais un Uint8Array ici.
      return { key: key as CryptoKey, alg: parsed.alg, kid: parsed.kid }
    })()
  }
  const secret = process.env.SUPABASE_JWT_SECRET
  if (secret && secret.length >= 32) {
    return Promise.resolve({ key: new TextEncoder().encode(secret), alg: "HS256" })
  }
  return Promise.reject(new ApiKeyConfigError("SUPABASE_JWT_SIGNING_KEY or SUPABASE_JWT_SECRET missing"))
}

/** Jeton Supabase de la personne, le temps d'un appel. `api_key` : la clé, pour le journal. */
export async function signAccessToken(userId: string, keyId: string): Promise<string> {
  signingKey ??= loadSigningKey()
  let signing: SigningKey
  try {
    signing = await signingKey
  } catch (error) {
    signingKey = null
    throw error
  }
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({ role: "authenticated", api_key: keyId })
    .setProtectedHeader({ alg: signing.alg, typ: "JWT", ...(signing.kid ? { kid: signing.kid } : {}) })
    .setSubject(userId)
    .setAudience("authenticated")
    .setIssuer(`${supabaseEnv().url}/auth/v1`)
    .setIssuedAt(now)
    .setExpirationTime(now + TOKEN_TTL_SECONDS)
    .sign(signing.key)
}

/** Un client Supabase sous un jeton donné : RLS de la personne, aucune session gardée. */
export function supabaseForToken(token: string): SupabaseClient {
  const { url, anonKey } = supabaseEnv()
  return createClient(url, anonKey, {
    accessToken: async () => token,
  })
}

/**
 * L'appelant d'une clé, ou `null` si elle est inconnue, révoquée ou expirée. La clé est relue en
 * base à chaque appel (révocation immédiate) par `verify_api_key`, qui pose sa date de dernier
 * usage. Lève `ApiKeyConfigError` si le serveur n'est pas configuré, une `Error` si la base répond mal.
 */
export async function authenticateApiKey(key: string): Promise<ApiCaller | null> {
  if (!KEY_SHAPE.test(key)) return null
  const { url, anonKey } = supabaseEnv()
  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await anon.rpc("verify_api_key", { p_key: key })
  if (error) throw new Error(`verify_api_key failed (${error.code ?? "unknown"})`)
  const rows: unknown = data
  const row = Array.isArray(rows) ? rows[0] : null
  if (!row || typeof row.user_id !== "string" || typeof row.key_id !== "string") return null
  const token = await signAccessToken(row.user_id, row.key_id)
  return {
    userId: row.user_id,
    keyId: row.key_id,
    keyPrefix: typeof row.prefix === "string" ? row.prefix : "",
    supabase: supabaseForToken(token),
  }
}
