import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const components = (dir: string) =>
  readdirSync(dir)
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.replace(".tsx", ""))

const readTree = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => readFileSync(join(dir, file), "utf8"))
    .join("\n")

// Un composant absent du catalogue n'est jamais regardé avec un contenu long, ni en thème sombre.
describe("design system catalogue", () => {
  const screens = readTree("src/app/design-system") + readTree("src/app/(dashboard)/design-system")
  // `Table` et `Calendar` s'y voient à travers `DataTable` et `DatePicker`.
  const shared = components("src/components")
    .filter((name) => screens.includes(`"@/components/${name}"`))
    .map((name) => readFileSync(`src/components/${name}.tsx`, "utf8"))
  const catalogue = [screens, ...shared].join("\n")

  it("should show every Shadcn component", () => {
    const missing = components("src/components/ui")
      // Monté une fois dans le layout racine ; le catalogue appelle `toast()`.
      .filter((name) => name !== "sonner")
      .filter((name) => !catalogue.includes(`"@/components/ui/${name}"`))

    expect(missing).toEqual([])
    expect(screens).toContain('from "sonner"')
  })
})
