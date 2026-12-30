import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { lireRegle, verifierRegles } from "../../scripts/check-framework-rules.mjs"

/**
 * Règles de `.claude/rules/` : une règle sans `paths` lisibles se charge à chaque session, une règle
 * dont les chemins ont disparu ne se charge plus jamais. Claude Code ne signale ni l'un ni l'autre.
 */

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

const regle = (paths: string[], entete = "", corps = "# Titre\n") =>
  `---\npaths:\n${paths.map((p) => `  - "${p}"\n`).join("")}${entete}---\n\n${corps}`

const walk = (dir: string, out: string[] = []): string[] => {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

function controler(regles: Record<string, string>, dossiers: string[], autres: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), "regles-"))
  roots.push(root)
  const fichiers = { ...Object.fromEntries(Object.entries(regles).map(([n, c]) => [`.claude/rules/${n}`, c])), ...autres }
  for (const [f, contenu] of Object.entries(fichiers)) {
    mkdirSync(join(root, f, ".."), { recursive: true })
    writeFileSync(join(root, f), contenu)
  }
  for (const d of dossiers) mkdirSync(join(root, d), { recursive: true })
  const errors: string[] = []
  const warnings: string[] = []
  verifierRegles({
    ROOT: root,
    read: (p: string) => readFileSync(p, "utf8"),
    walk,
    err: (m: string) => errors.push(m),
    warn: (m: string) => warnings.push(m),
  })
  return { errors, warnings }
}

const UI = regle(["src/components/**/*.tsx", "widgets/**/*.tsx"])
const MCP = regle(["src/mcp/**", "widgets/**"], 'optionnel: "src/mcp"\n')

describe("lireRegle", () => {
  it("should read the paths list and the optional capability", () => {
    expect(lireRegle(MCP)).toEqual({ paths: ["src/mcp/**", "widgets/**"], optionnel: "src/mcp" })
  })

  it("should reject a list with an unquoted path, which YAML would misread", () => {
    expect(lireRegle('---\npaths:\n  - "src/**"\n  - **/*.ts\n---\n').paths).toEqual([])
  })
})

describe("verifierRegles", () => {
  it("should accept rules whose folders exist", () => {
    expect(controler({ "ui.md": UI, "mcp.md": MCP }, ["src/components", "src/mcp", "widgets"])).toEqual({
      errors: [],
      warnings: [],
    })
  })

  it("should refuse an empty rules folder", () => {
    expect(controler({}, ["src"]).errors[0]).toContain(".claude/rules/ est vide ou absent")
  })

  it("should refuse a rule without readable paths, loaded at every session", () => {
    const { errors } = controler({ "ui.md": "# Interface\n" }, ["src/components"])
    expect(errors).toEqual([expect.stringContaining(".claude/rules/ui.md : `paths` absent ou illisible")])
  })

  it("should refuse a rule that no longer matches any folder", () => {
    const { errors } = controler({ "ui.md": UI }, ["src/features"])
    expect(errors).toEqual([expect.stringContaining(".claude/rules/ui.md : aucun de ses chemins n'existe")])
  })

  it("should warn on one dead path among live ones", () => {
    const { errors, warnings } = controler({ "ui.md": UI }, ["src/components"])
    expect(errors).toEqual([])
    expect(warnings).toEqual([".claude/rules/ui.md : chemin(s) sans dossier : widgets/**/*.tsx"])
  })

  it("should stay silent when an optional capability is not installed, on its paths and on those it covers", () => {
    // 99deco a retiré le canal MCP : `widgets/**` avertissait à chaque check (2026-12-07).
    expect(controler({ "ui.md": UI, "mcp.md": MCP }, ["src/components"])).toEqual({ errors: [], warnings: [] })
  })

  it("should refuse a rule too long to be followed", () => {
    const { errors } = controler({ "ui.md": regle(["src/components/**"], "", "ligne\n".repeat(250)) }, ["src/components"])
    expect(errors).toEqual([expect.stringContaining("lignes (max 250)")])
  })

  it("should warn about conventions a rule replaced, left in a derived project", () => {
    const { warnings } = controler({ "ui.md": UI }, ["src/components", "widgets"], {
      ".method/conventions/ui.md": "part du projet\n",
      ".method/conventions/_index.md": "# Index\n",
      ".method/conventions/tech-stack.md": "# Stack\n",
    })
    expect(warnings).toEqual([expect.stringContaining("_index.md, ui.md remplacé(s) par .claude/rules/")])
  })
})
