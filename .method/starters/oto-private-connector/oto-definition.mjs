// Génère `oto/connector.json`, la définition du connecteur privé Oto (starter
// `oto-private-connector`), depuis les contrats des routes `/api/v1` (`src/lib/api/contract.ts`) :
// contrats → OpenAPI 3.1 (Zod → JSON Schema) → `fromOpenApi` du profil Custom API
// (`@otomata_tech/connectors/custom-api`) → identité du connecteur complétée → `validate`.
// Écrite à la main, une définition diverge du code ; un test refuse un fichier qui n'est plus à jour.
//
// Lancé par `pnpm oto:definition`. `--check` : n'écrit rien, échoue si le fichier diffère.
//
// Les contrats et le paquet de connecteurs sont du TypeScript (le paquet ne publie que ses sources) :
// le script les charge par le module runner de Vite, qui résout l'alias `@/` comme les tests.
// `buildDefinition` reçoit ses dépendances en paramètres pour que le test l'appelle avec les siennes.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
export const DEFINITION_PATH = resolve(repoRoot, "oto/connector.json")

const BODY_METHODS = new Set(["POST", "PUT", "PATCH"])

/** Les noms `{x}` d'un chemin. */
function pathParameters(path) {
  return [...path.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1])
}

/** Une opération OpenAPI depuis un contrat : paramètres de chemin et de query, ou corps JSON. */
function operationOf(contract, toJSONSchema) {
  const input = toJSONSchema(contract.input, { target: "draft-2020-12", io: "input" })
  const output = toJSONSchema(contract.output, { target: "draft-2020-12", io: "output" })
  const properties = input.properties ?? {}
  const required = new Set(input.required ?? [])
  const inPath = new Set(pathParameters(contract.path))
  const example = contract.example ?? {}
  const parameters = []
  for (const [name, schema] of Object.entries(properties)) {
    if (!inPath.has(name) && BODY_METHODS.has(contract.method)) continue
    const parameter = { name, in: inPath.has(name) ? "path" : "query", required: inPath.has(name) || required.has(name), schema }
    if (typeof schema.description === "string") parameter.description = schema.description
    if (name in example) parameter.example = example[name]
    parameters.push(parameter)
  }
  const operation = { operationId: contract.name, summary: contract.summary, description: contract.description }
  if (parameters.length) operation.parameters = parameters
  if (BODY_METHODS.has(contract.method)) {
    const bodyProperties = Object.fromEntries(Object.entries(properties).filter(([name]) => !inPath.has(name)))
    const bodyRequired = [...required].filter((name) => !inPath.has(name))
    const schema = { type: "object", additionalProperties: false, properties: bodyProperties }
    if (bodyRequired.length) schema.required = bodyRequired
    const bodyExample = Object.fromEntries(Object.entries(example).filter(([name]) => !inPath.has(name)))
    operation.requestBody = { required: true, content: { "application/json": { schema, example: bodyExample } } }
  }
  operation.responses = { 200: { description: contract.summary, content: { "application/json": { schema: output } } } }
  return operation
}

/** Le document OpenAPI 3.1 des contrats, authentification `Bearer` (clé d'API, ADR-003). */
export function buildOpenApi(contracts, connector, toJSONSchema) {
  const paths = {}
  for (const contract of contracts) {
    paths[contract.path] ??= {}
    if (paths[contract.path][contract.method.toLowerCase()]) {
      throw new Error(`two contracts for ${contract.method} ${contract.path}`)
    }
    paths[contract.path][contract.method.toLowerCase()] = operationOf(contract, toJSONSchema)
  }
  return {
    openapi: "3.1.0",
    info: { title: connector.label, version: "1.0.0", description: connector.description },
    servers: [{ url: connector.baseUrl }],
    security: [{ apiKey: [] }],
    components: { securitySchemes: { apiKey: { type: "http", scheme: "bearer" } } },
    paths,
  }
}

/** Ce qu'Oto contrôle en plus du profil, sur l'adresse et l'espace (`connecteurs-prives.md` d'oto-core). */
function otoProblems(definition) {
  const problems = []
  const { connector } = definition
  const url = new URL(connector.base_url)
  if (url.protocol !== "https:") problems.push("connector.base_url: must start with https://")
  if (url.port !== "" && url.port !== "443") problems.push("connector.base_url: must use the port 443")
  if (url.search || url.hash || url.username) problems.push("connector.base_url: no query, fragment or user")
  if (connector.namespace !== connector.name) problems.push("connector.namespace: must equal connector.name")
  return problems
}

/**
 * La définition du connecteur, ou une erreur qui liste tous ses problèmes.
 * `customApi` : `{ fromOpenApi, validate }` du paquet ; `compile` : le validateur JSON Schema.
 */
export function buildDefinition({ contracts, connector, customApi, compile, toJSONSchema }) {
  const imported = customApi.fromOpenApi(buildOpenApi(contracts, connector, toJSONSchema), { compile })
  const problems = [
    ...imported.problems.map((p) => `${p.path}: ${p.code} ${p.message}`),
    ...imported.skipped.map((s) => `${s.method} ${s.path}: ${s.code} ${s.reason}`),
    ...imported.candidates.flatMap((c) => c.problems.map((p) => `${c.function.name}.${p.path}: ${p.code} ${p.message}`)),
  ]
  const byName = new Map(contracts.map((contract) => [contract.name, contract]))
  const functions = imported.candidates.map(({ function: fn }) => {
    const contract = byName.get(fn.name)
    const description = contract ? `${contract.summary} ${contract.description}` : fn.description
    // Une suppression reste `sensitive` (confirmation d'Oto) ; sinon la classe déclarée fait foi.
    if (fn.class === "sensitive") return { ...fn, description }
    return { ...fn, description, class: contract?.class ?? fn.class }
  })
  // 409 (état métier) manque à la table standard : l'assistant doit lire qu'il ne sert à rien de rejouer.
  const errors = [...(imported.connector.errors ?? [])]
  errors.splice(errors.findIndex((e) => e.status === 404) + 1, 0, {
    status: 409,
    code: "conflict",
    retryable: false,
    message: `${connector.label} refused: the object is not in a state that allows this action.`,
  })
  const definition = {
    connector: {
      ...imported.connector,
      errors,
      name: connector.name,
      namespace: connector.name,
      label: connector.label,
      description: connector.description,
      modes: ["byo_user"],
    },
    functions,
  }
  problems.push(...otoProblems(definition))
  problems.push(...customApi.validate(definition, compile).map((p) => `${p.path}: ${p.code} ${p.message}`))
  if (problems.length) throw new Error(`the Oto definition is refused:\n- ${problems.join("\n- ")}`)
  return definition
}

/** Le texte écrit dans `oto/connector.json` : stable, pour que le test compare au caractère près. */
export function serialize(definition) {
  return `${JSON.stringify(definition, null, 2)}\n`
}

/** Le validateur JSON Schema que reçoit le profil : Ajv 2020-12, sans juger `format`, `personal` connu. */
export async function schemaCompiler() {
  const { Ajv2020 } = await import("ajv/dist/2020.js")
  const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true })
  ajv.addKeyword({ keyword: "personal", schemaType: "boolean" })
  const compiled = new WeakMap()
  return (schema) => {
    const check = compiled.get(schema) ?? ajv.compile(schema)
    compiled.set(schema, check)
    return (value) => (check(value) ? [] : [...(check.errors ?? [])])
  }
}

async function main() {
  const { runnerImport } = await import("vite")
  const config = {
    configFile: false,
    root: repoRoot,
    logLevel: "error",
    resolve: { alias: { "@": resolve(repoRoot, "src") } },
    // Le paquet publie du TypeScript : Vite le transforme au lieu de le laisser à Node.
    ssr: { noExternal: ["@otomata_tech/connectors"] },
  }
  const load = async (id) => (await runnerImport(id, config)).module
  const [api, customApi, z] = await Promise.all([
    load(resolve(repoRoot, "src/lib/api/contract.ts")),
    load("@otomata_tech/connectors/custom-api"),
    load("zod/v4"),
  ])
  const definition = buildDefinition({
    contracts: api.API_CONTRACTS,
    connector: api.OTO_CONNECTOR,
    customApi,
    compile: await schemaCompiler(),
    toJSONSchema: z.toJSONSchema,
  })
  const text = serialize(definition)
  if (process.argv.includes("--check")) {
    let current = ""
    try {
      current = readFileSync(DEFINITION_PATH, "utf8")
    } catch {
      current = ""
    }
    if (current !== text) {
      console.error("oto/connector.json is not up to date: run pnpm oto:definition")
      process.exit(1)
    }
    console.log("oto/connector.json is up to date")
    return
  }
  mkdirSync(dirname(DEFINITION_PATH), { recursive: true })
  writeFileSync(DEFINITION_PATH, text)
  console.log(`oto/connector.json written: ${definition.functions.length} function(s)`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
