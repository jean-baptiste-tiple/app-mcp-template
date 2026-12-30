import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"

import { DataTable, type Column } from "@/components/data-table"

afterEach(cleanup)

type Item = { name: string; note: string; count: number }

const ITEMS: Item[] = [
  { name: "Premier", note: "Une note", count: 3 },
  { name: "Second", note: "Une autre", count: 7 },
]

const COLUMNS: Column<Item>[] = [
  { key: "name", header: "Nom", width: "fill", total: "2 lignes" },
  { key: "note", header: "Note", width: "fill", hideBelow: "xl" },
  { key: "count", header: "Nombre", align: "right", total: 10 },
]

describe("DataTable", () => {
  it("should share the free width between the fill columns visible at each tier", () => {
    const { container } = render(<DataTable columns={COLUMNS} data={ITEMS} />)

    // Une seule colonne `fill` tant que « Note » est masquée : elle prend toute la place.
    expect(container.firstElementChild?.getAttribute("style")).toBe(
      "--fill-base: 100%; --fill-md: 100%; --fill-xl: 50%; --fill-4xl: 50%;"
    )
  })

  it("should keep the full text of a truncated cell as its title, not on fit columns", () => {
    render(<DataTable columns={COLUMNS} data={ITEMS} />)

    expect(screen.getByRole("cell", { name: "Premier" })).toHaveAttribute("title", "Premier")
    expect(screen.getByRole("cell", { name: "3" })).not.toHaveAttribute("title")
  })

  it("should show the totals in the table footer", () => {
    render(<DataTable columns={COLUMNS} data={ITEMS} />)

    const footer = screen.getAllByRole("rowgroup")[2]
    expect(within(footer).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "2 lignes",
      "",
      "10",
    ])
  })

  it("should expose the sort state and link to the next one", () => {
    render(
      <DataTable
        columns={[
          { key: "name", header: "Nom", sort: { href: "?sort=nom:desc", direction: "asc" } },
          { key: "count", header: "Nombre", sort: { href: "?sort=nombre:desc", direction: null } },
          { key: "note", header: "Note" },
        ]}
        data={ITEMS}
      />
    )

    const header = (name: string) => screen.getByRole("columnheader", { name })
    expect(header("Nom")).toHaveAttribute("aria-sort", "ascending")
    expect(header("Nombre")).toHaveAttribute("aria-sort", "none")
    expect(header("Note")).not.toHaveAttribute("aria-sort")
    expect(within(header("Nombre")).getByRole("link")).toHaveAttribute("href", "?sort=nombre:desc")
  })

  it("should announce one link per row, on the first column", () => {
    render(<DataTable columns={COLUMNS} data={ITEMS} rowHref={(item) => `/items/${item.count}`} />)

    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/items/3",
      "/items/7",
    ])
    expect(screen.getByRole("link", { name: "Premier" })).toBeInTheDocument()
  })

  it("should make every cell clickable while each keeps its own title", () => {
    render(<DataTable columns={COLUMNS} data={ITEMS} rowHref={(item) => `/items/${item.count}`} />)

    // Un lien étiré sur la ligne afficherait « Premier » au survol de la note.
    const note = screen.getByRole("cell", { name: "Une note" })
    expect(note).toHaveAttribute("title", "Une note")
    const link = within(note).getByRole("link", { hidden: true })
    expect(link).toHaveAttribute("href", "/items/3")
    expect(link).toHaveAttribute("tabindex", "-1")
  })

  it("should show the empty message without totals", () => {
    render(<DataTable columns={COLUMNS} data={[]} emptyMessage="Rien à traiter" />)

    expect(screen.getByRole("cell", { name: "Rien à traiter" })).toBeInTheDocument()
    expect(screen.queryByText("2 lignes")).not.toBeInTheDocument()
  })
})
