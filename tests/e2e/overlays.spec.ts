import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

// Contenu plus haut que l'écran dans chaque surface flottante : elle tient à l'écran, défile, et
// ses boutons restent visibles. Un exemple court ne montre jamais ce défaut.
const SURFACES = [
  { name: "Long : Popover", role: "dialog" },
  { name: "Long : DropdownMenu", role: "menu" },
  { name: "Long : Dialog", role: "dialog", footer: "Enregistrer" },
  { name: "Long : AlertDialog", role: "alertdialog", footer: "Supprimer 15 fichiers" },
  { name: "Long : Sheet", role: "dialog", footer: "Exporter" },
  { name: "Long : CommandDialog", role: "dialog" },
] as const

const FIELDS = [
  { name: "Priorité", role: "listbox" },
  { name: "Pays", role: "dialog" },
  { name: "Cinq thèmes", role: "dialog" },
] as const

// Pas 1 : une position au demi-pixel donne 0,9999998.
const WHOLE = { ratio: 0.99 }

/** Vrai quand la dernière entrée est visible après défilement de la zone qui déborde. */
const reachesEnd = (surface: Locator) =>
  surface.evaluate((root) => {
    const scroller = [root, ...root.querySelectorAll("*")].find(
      (node) =>
        node.scrollHeight > node.clientHeight + 1 &&
        /auto|scroll/.test(getComputedStyle(node).overflowY)
    )
    if (!scroller) return true
    scroller.scrollTop = scroller.scrollHeight
    const last = [...scroller.querySelectorAll("li, label, textarea, [role=menuitem], [role=option]")].at(-1)
    return !last || last.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom + 1
  })

async function openCatalogue(page: Page) {
  await page.goto("/design-system", { timeout: 30_000, waitUntil: "networkidle" })
}

async function expectSurface(page: Page, trigger: Locator, role: "dialog" | "alertdialog" | "menu" | "listbox") {
  await trigger.click()
  const surface = page.getByRole(role).last()
  await expect(surface).toBeInViewport(WHOLE)
  return surface
}

async function close(page: Page, surface: Locator, trigger: Locator) {
  await page.keyboard.press("Escape")
  await expect(surface).toBeHidden()
  await expect(trigger).toBeFocused()
}

for (const viewport of [
  { width: 375, height: 600 },
  { width: 1280, height: 500 },
]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test("keeps every long surface on screen, down to its last entry", async ({ page }) => {
      await openCatalogue(page)
      for (const { name, role, ...surfaceOptions } of SURFACES) {
        await test.step(name, async () => {
          const trigger = page.getByRole("button", { name, exact: true })
          const surface = await expectSurface(page, trigger, role)
          if ("footer" in surfaceOptions) {
            await expect(surface.getByRole("button", { name: surfaceOptions.footer })).toBeInViewport(WHOLE)
          }
          expect(await reachesEnd(surface)).toBe(true)
          await close(page, surface, trigger)
        })
      }
      for (const { name, role } of FIELDS) {
        await test.step(name, async () => {
          const trigger = page.getByRole("combobox", { name, exact: true })
          const surface = await expectSurface(page, trigger, role)
          expect(await reachesEnd(surface)).toBe(true)
          await close(page, surface, trigger)
        })
      }
    })
  })
}

test("keeps a submenu on screen on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await openCatalogue(page)
  await page.getByRole("button", { name: "Court : DropdownMenu", exact: true }).click()
  await page.getByRole("menuitem", { name: "Exporter en" }).press("ArrowRight")

  const submenu = page.getByRole("menu").last()
  await expect(submenu.getByRole("menuitem")).toHaveCount(3)
  await expect(submenu).toBeInViewport(WHOLE)
})

test("scrolls a list with the wheel inside a dialog, and closes the list alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "pas de molette au doigt")
  await openCatalogue(page)
  await page.getByRole("button", { name: "Long : Dialog", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Modifier la fiche" })
  await dialog.getByRole("combobox", { name: "Pays" }).click()

  const list = page.getByRole("listbox")
  await list.hover()
  await page.mouse.wheel(0, -2000)
  await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBe(0)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)

  await page.keyboard.press("Escape")
  await expect(list).toBeHidden()
  await expect(dialog).toBeVisible()
})

test("has no serious or critical accessibility violations with a surface open", async ({ page }) => {
  await openCatalogue(page)
  for (const { name, role } of SURFACES) {
    await test.step(name, async () => {
      const trigger = page.getByRole("button", { name, exact: true })
      const surface = await expectSurface(page, trigger, role)
      // Fin de l'animation d'ouverture : axe mesurerait un contraste à moitié transparent.
      await surface.evaluate((node) =>
        Promise.all(node.getAnimations({ subtree: true }).map((animation) => animation.finished))
      )
      // La surface seule : Radix masque le reste de la page (`aria-hidden`) en piégeant le focus,
      // ce qu'axe prend pour des éléments focusables cachés.
      const { violations } = await new AxeBuilder({ page })
        .include(`[role="${role}"]`)
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze()
      const blocking = violations.filter((v) => v.impact === "serious" || v.impact === "critical")
      expect(
        blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)
      ).toEqual([])
      await close(page, surface, trigger)
    })
  }
})
