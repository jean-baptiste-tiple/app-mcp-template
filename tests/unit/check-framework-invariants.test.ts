import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { verifierGlobsVivants, verifierInvariants } from "../../scripts/check-framework-invariants.mjs"

const roots: string[] = []

function allErrorsFor(
  files: Record<string, string>,
  warnings: string[] = [],
  prepare: (root: string) => void = () => {}
): string[] {
  const root = mkdtempSync(join(tmpdir(), "invariants-"))
  roots.push(root)
  for (const [f, content] of Object.entries(files)) {
    mkdirSync(join(root, f, ".."), { recursive: true })
    writeFileSync(join(root, f), content)
  }
  prepare(root)
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const e of readdirSync(dir)) {
      const p = join(dir, e)
      if (statSync(p).isDirectory()) walk(p, out)
      else out.push(p)
    }
    return out
  }
  const errors: string[] = []
  verifierInvariants({
    ROOT: root,
    read: (p: string) => readFileSync(p, "utf8"),
    walk,
    err: (m: string) => errors.push(m),
    warn: (m: string) => warnings.push(m),
  })
  return errors
}

/** Erreurs remontées pour un seul fichier .tsx d'une ligne (les autres invariants sont ignorés). */
function uiErrorsFor(path: string, line: string): string[] {
  return allErrorsFor({ [path]: `${line}\n` }).filter((m) => m.startsWith(`${path}:`))
}

afterEach(() => {
  for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true })
})

describe("verifierInvariants — invariants UI", () => {
  const COMPONENT = "src/components/foo.tsx"
  const SHADCN = "src/components/ui/foo.tsx"

  it("should fail on an em dash in a visible string", () => {
    const errors = uiErrorsFor(COMPONENT, "<p>Titre — sous-titre</p>")
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("ui-patterns.md § Texte visible")
  })

  it("should fail on an en dash in a widget", () => {
    expect(uiErrorsFor("widgets/card/main.tsx", "<p>Titre – sous-titre</p>")).toHaveLength(1)
  })

  it("should ignore an em dash in a comment line", () => {
    expect(uiErrorsFor(COMPONENT, "{/* Sidebar — fixe */}")).toHaveLength(0)
  })

  it("should fail on a screen height, with or without a variant prefix", () => {
    const errors = uiErrorsFor(COMPONENT, '<div className="md:min-h-screen" />')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("ui-patterns.md § Responsive")
  })

  it("should skip src/components/ui/** for the screen height rule", () => {
    expect(uiErrorsFor(SHADCN, '<div className="h-screen" />')).toHaveLength(0)
  })

  it("should fail on a hard-coded hex color in a style", () => {
    const errors = uiErrorsFor(COMPONENT, '<div style={{ color: "#ff0000" }} />')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("ui-patterns.md § Design system verrouillé")
  })

  it("should fail on an arbitrary color class", () => {
    expect(uiErrorsFor(COMPONENT, '<div className="bg-[var(--brand)]" />')).toHaveLength(1)
  })

  it("should not report a size arbitrary value as a color", () => {
    expect(uiErrorsFor(COMPONENT, '<div className="border-[3px]" />')).toHaveLength(0)
  })

  it("should skip widgets/** for the hard-coded color rule", () => {
    expect(uiErrorsFor("widgets/card/main.tsx", 'const dot = { background: "rgb(0, 128, 0)" }')).toHaveLength(0)
  })

  it("should fail on an arbitrary text size, radius or z-index", () => {
    const errors = uiErrorsFor(COMPONENT, '<div className="rounded-[10px]" />')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("ui-patterns.md § Design system verrouillé")
  })

  it("should skip src/components/ui/** for the arbitrary value rule", () => {
    expect(uiErrorsFor(SHADCN, '<div className="text-[15px] z-[60]" />')).toHaveLength(0)
  })

  it("should fail on a dark: variant applied to a color utility", () => {
    const errors = uiErrorsFor(COMPONENT, '<div className="bg-card dark:hover:bg-background" />')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("`dark:`")
  })

  it("should allow a dark: variant on a non-color utility", () => {
    expect(uiErrorsFor(COMPONENT, '<Sun className="dark:rotate-90 dark:scale-0" />')).toHaveLength(0)
  })

  it("should fail on a lucide-react import outside src/components/ui/**", () => {
    const errors = uiErrorsFor(COMPONENT, 'import { X } from "lucide-react"')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("ui-patterns.md § Icônes")
  })

  it("should allow a lucide-react import inside src/components/ui/**", () => {
    expect(uiErrorsFor(SHADCN, 'import { X } from "lucide-react"')).toHaveLength(0)
  })

  it("should fail on outline-none without a focus-visible style", () => {
    const errors = uiErrorsFor(COMPONENT, '<input className="focus:outline-none" />')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("accessibility-patterns.md § Ordre de focus")
  })

  it("should allow outline-none paired with focus-visible on the same line", () => {
    expect(
      uiErrorsFor(COMPONENT, '<input className="outline-none focus-visible:ring-1 focus-visible:ring-ring" />')
    ).toHaveLength(0)
  })

  it("should fail on onClick on a div", () => {
    const errors = uiErrorsFor(COMPONENT, '<div className="p-2" onClick={toggle}>')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("accessibility-patterns.md § Ordre de focus")
  })

  it("should allow onClick on a button", () => {
    expect(uiErrorsFor(COMPONENT, "<button onClick={toggle}>")).toHaveLength(0)
  })
})

describe("verifierInvariants — règles de base hors @layer dans globals.css", () => {
  const CSS = "src/app/globals.css"
  const cssErrors = (css: string) => allErrorsFor({ [CSS]: css }).filter((m) => m.startsWith(`${CSS}:`))

  it("should fail on an unlayered universal rule, which beats every border utility", () => {
    const errors = cssErrors("/* base */\n* {\n  border-color: var(--border);\n}\n")
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(`${CSS}:2`)
    expect(errors[0]).toContain("@layer base")
  })

  it("should fail on an unlayered element or attribute selector inside a list", () => {
    expect(cssErrors('.foo,\nbutton,\n[role="tab"] {\n  cursor: pointer;\n}\n')).toHaveLength(1)
  })

  it("should fail on an unlayered rule nested in a media query", () => {
    const errors = cssErrors("@media print {\n  a { color: black; }\n  .foo { color: black; }\n}\n")
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(`${CSS}:2`)
  })

  it("should pass when the same rules are inside @layer base", () => {
    const rules = "* {\n    border-color: var(--border);\n  }\n  body {\n    color: red;\n  }"
    expect(cssErrors(`@layer base {\n  ${rules}\n}\n`)).toEqual([])
  })

  it("should pass on tokens, themes, at-rules and custom properties only", () => {
    const css = [
      '@import "tailwindcss";',
      "@theme inline {\n  @keyframes a {\n    from { height: 0; }\n  }\n}",
      ":root {\n  --a: 1;\n}",
      ".dark {\n  --a: 2;\n}",
      "html {\n  --b: 3;\n}",
    ].join("\n")
    expect(cssErrors(css)).toEqual([])
  })
})

describe("verifierInvariants — surfaces flottantes sans hauteur maximale", () => {
  const UI = "src/components/ui/surface.tsx"
  const surfaceErrors = (code: string) =>
    allErrorsFor({ [UI]: code }).filter((message) => message.startsWith(`${UI}:`))
  const content = (primitive: string, classes: string) =>
    `<${primitive}\n  className={cn("${classes}", className)}\n  {...props}\n/>\n`

  it("should fail on the Shadcn dialog, menu and submenu templates", () => {
    for (const primitive of [
      "DialogPrimitive.Content",
      "DropdownMenuPrimitive.Content",
      "DropdownMenuPrimitive.SubContent",
    ]) {
      const errors = surfaceErrors(content(primitive, "z-50 overflow-hidden p-1"))
      expect(errors).toHaveLength(1)
      expect(errors[0]).toContain("ui-patterns.md § Surfaces flottantes")
    }
  })

  it("should fail when the height is bounded but nothing scrolls", () => {
    expect(surfaceErrors(content("PopoverPrimitive.Content", "max-h-96 overflow-hidden"))).toHaveLength(1)
  })

  it("should pass when the surface is bounded and scrolls, itself or through its viewport", () => {
    expect(surfaceErrors(content("DialogPrimitive.Content", "max-h-96 overflow-y-auto"))).toEqual([])
    expect(
      surfaceErrors(`${content("SelectPrimitive.Content", "max-h-96")}<SelectPrimitive.Viewport />`)
    ).toEqual([])
  })

  it("should read the classes held by a cva of the same file", () => {
    const sheet = (classes: string) =>
      `const sheetVariants = cva(\n  "${classes}"\n)\n<SheetPrimitive.Content\n  className={cn(sheetVariants({ side }), className)}\n>\n`
    expect(surfaceErrors(sheet("max-h-dvh overflow-y-auto"))).toEqual([])
    expect(surfaceErrors(sheet("fixed"))).toHaveLength(1)
  })

  it("should ignore contents that stay in the page flow, and tooltips", () => {
    expect(surfaceErrors(content("TabsPrimitive.Content", "mt-2"))).toEqual([])
    expect(surfaceErrors(content("TooltipPrimitive.Content", "z-50"))).toEqual([])
  })
})

describe("verifierInvariants — maquettes jetables", () => {
  const relances = "src/app/(dashboard)/maquettes-temp/relances"
  const files = {
    [`${relances}/a/page.tsx`]: "export default function A() {}\n",
    [`${relances}/b/page.tsx`]: "export default function B() {}\n",
  }
  const messages = (toStage: string[]) => {
    const warnings: string[] = []
    const errors = allErrorsFor(files, warnings, (root) => {
      execFileSync("git", ["init", "-q"], { cwd: root })
      if (toStage.length > 0) execFileSync("git", ["add", ...toStage], { cwd: root })
    })
    const only = (list: string[]) => list.filter((m) => m.includes("maquettes jetables"))
    return { errors: only(errors), warnings: only(warnings) }
  }

  it("should fail once per subject when git tracks its mockups", () => {
    const { errors, warnings } = messages(["src"])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(`${relances} :`)
    expect(warnings).toEqual([])
  })

  it("should only warn while the user is choosing, so that other commits still pass", () => {
    const { errors, warnings } = messages([])
    expect(errors).toEqual([])
    expect(warnings).toHaveLength(1)
  })
})

describe("verifierInvariants — direction du projet", () => {
  const systeme = (aimes: string, refuses: string) =>
    `## Direction\n\n| Champ | Valeur |\n|---|---|\n| **Produits aimés** | ${aimes} |\n| **Produits refusés** | ${refuses} |\n`
  const avertissements = (files: Record<string, string>) => {
    const warnings: string[] = []
    allErrorsFor(files, warnings)
    return warnings.filter((w) => w.includes("§ Direction"))
  }

  it("should warn in a derived project while a row is missing or still the placeholder", () => {
    const [warning] = avertissements({ "docs/design/system.md": systeme("Linear : listes denses", "_trois produits_") })
    expect(warning).toContain("Produits refusés à remplir")
    expect(avertissements({ "docs/design/system.md": "## Direction\n" })).toHaveLength(1)
  })

  it("should stay silent once filled, and in the template itself", () => {
    expect(avertissements({ "docs/design/system.md": systeme("Linear : listes denses", "SAP : menus") })).toEqual([])
    expect(
      avertissements({ "docs/design/system.md": systeme("_a_", "_b_"), ".method/sync-manifest.json": "{}" })
    ).toEqual([])
  })
})

describe("verifierInvariants — pins et Dependabot", () => {
  const MAJORS = '      - dependency-name: "*"\n        update-types: ["version-update:semver-major"]'

  function dependabotYml(ignores: string[]): string {
    return [
      "version: 2",
      "updates:",
      "  - package-ecosystem: npm",
      "    directory: /",
      "    groups:",
      "      mineures-et-patchs:",
      '        patterns: ["*"]',
      '        update-types: ["minor", "patch"]',
      "    ignore:",
      ...ignores,
      "",
    ].join("\n")
  }

  /** Erreurs Dependabot pour ces dépendances ; `yml` à `null` = pas de .github/dependabot.yml. */
  function dependabotErrorsFor(
    dependencies: Record<string, string>,
    yml: string | null,
    warnings: string[] = []
  ): string[] {
    const files: Record<string, string> = { "package.json": JSON.stringify({ dependencies }) }
    if (yml !== null) files[".github/dependabot.yml"] = yml
    return allErrorsFor(files, warnings).filter((m) => m.includes("dependabot.yml"))
  }

  it("should fail on an exact pin without an ignore entry", () => {
    const errors = dependabotErrorsFor({ jose: "6.2.12" }, dependabotYml([MAJORS]))
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("`jose` épinglé en `6.2.12`")
    expect(errors[0]).toContain("deployment-patterns.md § Dependabot")
  })

  it("should pass on an exact pin with a minor ignore entry", () => {
    const yml = dependabotYml([MAJORS, "      - dependency-name: jose", '        update-types: ["version-update:semver-minor"]'])
    expect(dependabotErrorsFor({ jose: "6.2.12" }, yml)).toHaveLength(0)
  })

  it("should treat a tilde range as a pin", () => {
    const errors = dependabotErrorsFor({ typescript: "~5.8.3" }, dependabotYml([MAJORS]))
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("`typescript` épinglé en `~5.8.3`")
  })

  it("should ignore a caret range", () => {
    expect(dependabotErrorsFor({ zod: "^3" }, dependabotYml([MAJORS]))).toHaveLength(0)
  })

  it("should only warn when dependabot.yml is absent", () => {
    const warnings: string[] = []
    expect(dependabotErrorsFor({ jose: "6.2.12" }, null, warnings)).toHaveLength(0)
    expect(warnings.some((w) => w.includes("Dependabot non configuré"))).toBe(true)
  })

  it("should fail when majors are not ignored globally", () => {
    const errors = dependabotErrorsFor({ zod: "^3" }, dependabotYml([]))
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("les majeures ne sont pas ignorées globalement")
  })

  it("should read a quoted entry with a trailing comment", () => {
    const yml = dependabotYml([
      MAJORS,
      '      - dependency-name: "@modelcontextprotocol/sdk" # peer EXACT de mcp-handler',
      '        update-types: ["version-update:semver-minor", "version-update:semver-patch"]',
    ])
    expect(dependabotErrorsFor({ "@modelcontextprotocol/sdk": "1.26.0" }, yml)).toHaveLength(0)
  })
})

describe("verifierInvariants — hooks branchés sur PowerShell", () => {
  const settings = (matcher: string) =>
    JSON.stringify({
      hooks: {
        PreToolUse: [
          { matcher, hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/enforce-git-gate.mjs"' }] },
        ],
      },
    })
  const erreursSettings = (matcher: string) =>
    allErrorsFor({ ".claude/settings.json": settings(matcher) }).filter((m) => m.includes("settings.json"))

  it("should fail when the git gate only watches Bash", () => {
    // Un `git commit` lancé par l'outil PowerShell passait sans gate (app-pmo, 2026-11-24).
    const errors = erreursSettings("Bash")
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("PowerShell")
  })

  it("should accept a gate that watches Bash and PowerShell", () => {
    expect(erreursSettings("Bash|PowerShell")).toHaveLength(0)
  })
})

describe("verifierInvariants — caractères de contrôle dans la méthode", () => {
  const controles = (files: Record<string, string>) =>
    allErrorsFor(files).filter((m) => m.includes("caractère de contrôle"))

  it("should fail on a control byte in a convention (a Windows path decoded as an escape)", () => {
    // `C:\apps\app-pmo` écrit par un outil qui interprète `\a` : deux octets BEL dans
    // database-patterns.md de treso-luciole, invisibles à la relecture (2026-11-24).
    const errors = controles({ ".method/conventions/database-patterns.md": "Dossier `C:\u0007pps\u0007pp-pmo`\n" })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(".method/conventions/database-patterns.md:1")
  })

  it("should fail on a control byte in a story under docs/", () => {
    // `C:\apps` écrit dans une story par un script Python en ligne (99deco, 2026-12-07).
    const errors = controles({ "docs/stories/E06-S02.md": "Recette : `C:\u0007pps\\99deco`\n" })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("docs/stories/E06-S02.md:1")
  })

  it("should ignore the worktrees of other branches under .claude/worktrees", () => {
    // Un worktree d'une autre session porte l'arbre d'une autre branche : son défaut n'est pas
    // celui de ce dépôt, et le refuser bloquait le verify du checkout (treso-luciole, 2026-11-25).
    expect(controles({ ".claude/worktrees/autre/docs/a.md": "C:\u0007pps\n" })).toHaveLength(0)
  })

  it("should accept tabs and CRLF", () => {
    expect(controles({ "CLAUDE.md": "a\tb\r\nc\n", ".claude/skills/dev/SKILL.md": "ok\n" })).toHaveLength(0)
  })
})

describe("verifierGlobsVivants — capacités non installées", () => {
  const INDEX = [
    "## Conventions par tag",
    "",
    "### Capacités non installées",
    "",
    "| Tag | Activé par | Vérifiable par |",
    "|-----|------------|----------------|",
    "| `supabase` | starter `supabase-auth` installé | `@supabase/ssr` dans `package.json` |",
    "| `mcp` | canal MCP du template | dossier `src/mcp/` présent |",
    "",
    "## Règles de routing",
    "",
  ].join("\n")
  const TAGS = [
    { tag: "mcp", globs: ["src/mcp/**", "widgets/**"] },
    { tag: "ui", globs: ["src/components/**/*.tsx", "widgets/**/*.tsx"] },
    { tag: "supabase", globs: ["supabase/**"] },
    { tag: "deploy", globs: [".github/workflows/**", "supabase/config.toml"] },
    { tag: "api", globs: ["src/lib/actions/**", "src/components/**/*-form.tsx"] },
  ]

  function controler(dirs: string[]) {
    const root = mkdtempSync(join(tmpdir(), "globs-"))
    roots.push(root)
    for (const d of dirs) mkdirSync(join(root, d), { recursive: true })
    const errors: string[] = []
    const warnings: string[] = []
    verifierGlobsVivants({
      ROOT: root,
      indexSrc: INDEX,
      tags: TAGS,
      err: (m: string) => errors.push(m),
      warn: (m: string) => warnings.push(m),
    })
    return { errors, warnings }
  }

  it("should not warn on the globs of the MCP channel when src/mcp/ and widgets/ are removed", () => {
    // 99deco a retiré le canal (connecteur privé Oto) : `mcp` et `widgets/**/*.tsx` de `ui`
    // avertissaient à chaque check:framework (2026-12-07).
    const { errors, warnings } = controler(["src/components", ".github/workflows", "src/lib/actions"])
    expect(errors).toHaveLength(0)
    expect(warnings).toHaveLength(0)
  })

  it("should check the MCP globs when src/mcp/ is present", () => {
    const { errors, warnings } = controler(["src/mcp", "src/components", ".github/workflows", "src/lib/actions"])
    expect(errors).toHaveLength(0)
    expect(warnings).toHaveLength(2)
    expect(warnings.join("\n")).toContain("tag `mcp` — glob(s) sans dossier correspondant : widgets/**")
    expect(warnings.join("\n")).toContain("tag `ui` — glob(s) sans dossier correspondant : widgets/**/*.tsx")
  })

  it("should not warn on a glob of another tag covered by an uninstalled capability", () => {
    // `supabase/config.toml` de `deploy` relève du starter supabase-auth, absent ici.
    const { warnings } = controler(["src/components", ".github/workflows", "src/lib/actions"])
    expect(warnings.join("\n")).not.toContain("supabase/config.toml")
  })

  it("should still warn on a dead glob that no uninstalled capability covers", () => {
    const { warnings } = controler(["src/components", ".github/workflows"])
    expect(warnings).toEqual(["_index.md : tag `api` — glob(s) sans dossier correspondant : src/lib/actions/**"])
  })

  it("should still fail when every glob of an installed tag is dead", () => {
    const { errors } = controler(["src/mcp", ".github/workflows", "src/lib/actions"])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("tag `ui` — aucun de ses globs ne peut matcher")
  })
})
