import { startTransition } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"

import { TooltipProvider } from "@/components/ui/tooltip"
import { createSampleClientAction } from "@/lib/actions/sample-client"
import RecordPage from "@/app/(dashboard)/design-system/fiche/page"
import FormPage from "@/app/(dashboard)/design-system/formulaire/page"
import ListPage from "@/app/(dashboard)/design-system/liste/page"
import { CLIENTS, RECORD } from "@/app/(dashboard)/design-system/sample-data"
import OverviewPage from "@/app/(dashboard)/design-system/tableau-de-bord/page"

const router = { replace: vi.fn(), push: vi.fn() }
let search = ""

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/design-system/liste",
  useSearchParams: () => new URLSearchParams(search),
  unstable_rethrow: vi.fn(),
}))
vi.mock("@/lib/actions/sample-client", () => ({ createSampleClientAction: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  search = ""
})
afterEach(cleanup)

const LIST = "/design-system/liste"

async function renderList(query = "") {
  search = query
  render(await ListPage({ searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(query))) }))
}
const rowTexts = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent?.replace(/\s/g, " "))

describe("ListPage", () => {
  it("should show every client with totals that match the rows", async () => {
    await renderList()

    expect(screen.getByRole("heading", { level: 1, name: "Clients" })).toBeInTheDocument()
    const rows = screen.getAllByRole("row")
    expect(rows).toHaveLength(16)
    expect(rowTexts(rows[15])).toEqual(["14 clients", "", "", "1 149 771 €", "18 548 €", ""])
  })

  it("should recompute the totals on the filtered rows", async () => {
    await renderList("impaye=1")

    const rows = screen.getAllByRole("row")
    expect(rowTexts(rows[rows.length - 1])).toEqual(["4 clients", "", "", "228 265 €", "18 548 €", ""])
    expect(screen.getByRole("button", { name: "Avec impayé" })).toHaveAttribute("aria-pressed", "true")
  })

  it("should offer to reset when nothing matches", async () => {
    await renderList("q=tessendier")

    expect(screen.getByRole("heading", { name: "Aucun client trouvé" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Réinitialiser" })).toHaveAttribute("href", LIST)
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("should show every owner when the URL names an unknown one", async () => {
    await renderList("responsable=inconnu")

    expect(screen.getByRole("combobox", { name: "Responsable" })).toHaveTextContent("Tous les responsables")
    expect(screen.getAllByRole("row")).toHaveLength(16)
  })

  it("should only offer to create a client when there is none at all", async () => {
    const clients = CLIENTS.splice(0)
    try {
      await renderList()
    } finally {
      CLIENTS.push(...clients)
    }

    expect(screen.getByRole("heading", { name: "Aucun client" })).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "Nouveau client" })).toHaveLength(1)
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Réinitialiser" })).not.toBeInTheDocument()
  })

  it("should keep the filters when sorting, and reverse the active sort", async () => {
    await renderList("impaye=1&sort=ca:desc")

    const sortLink = (name: string) =>
      within(screen.getByRole("columnheader", { name })).getByRole("link").getAttribute("href")
    expect(sortLink("CA HT 12 mois")).toBe(`${LIST}?impaye=1&sort=ca%3Aasc`)
    expect(sortLink("Client")).toBe(`${LIST}?impaye=1&sort=nom%3Aasc`)
    expect(sortLink("Dernier échange")).toBe(`${LIST}?impaye=1&sort=echange%3Adesc`)
  })

  it("should keep every filter while the server has not answered yet", async () => {
    // Comme le routeur de Next : la transition reste en cours jusqu'à la réponse.
    const answers: (() => void)[] = []
    router.replace.mockImplementation(() => {
      startTransition(() => new Promise<void>((resolve) => answers.push(resolve)))
    })
    await renderList("sort=ca:desc")

    const searchbox = screen.getByRole("searchbox", { name: "Rechercher un client" })
    fireEvent.change(searchbox, { target: { value: "angers" } })
    expect(router.replace).toHaveBeenLastCalledWith(`${LIST}?sort=ca%3Adesc&q=angers`, { scroll: false })
    expect(searchbox).toHaveValue("angers")

    const overdue = screen.getByRole("button", { name: "Avec impayé" })
    fireEvent.click(overdue)
    expect(router.replace).toHaveBeenLastCalledWith(`${LIST}?sort=ca%3Adesc&q=angers&impaye=1`, {
      scroll: false,
    })
    expect(overdue).toHaveAttribute("aria-pressed", "true")

    await act(async () => answers.forEach((answer) => answer()))
    router.replace.mockReset()
  })

  it("should leave a clean URL when the last filter is removed", async () => {
    await renderList("impaye=1")

    fireEvent.click(screen.getByRole("button", { name: "Avec impayé" }))
    expect(router.replace).toHaveBeenLastCalledWith(LIST, { scroll: false })
  })
})

describe("RecordPage", () => {
  const renderRecord = () =>
    render(
      <TooltipProvider>
        <RecordPage />
      </TooltipProvider>
    )

  it("should show the figures, then the invoices and contacts of the client", () => {
    renderRecord()

    expect(screen.getByRole("heading", { level: 1, name: "Ateliers Brévannes" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Clients" })).toHaveAttribute("href", LIST)
    expect(within(screen.getByRole("group", { name: "Chiffres clés" })).getByText("4 812,60 €")).toBeVisible()
    expect(within(screen.getByRole("region", { name: "Factures 2026" })).getAllByRole("row")).toHaveLength(8)
    expect(screen.getByRole("cell", { name: "Impayée, 23 j" })).toBeInTheDocument()
    expect(within(screen.getByRole("region", { name: "Échanges" })).getAllByRole("row")).toHaveLength(5)
  })

  it("should name the amount and the recipient before sending a reminder", async () => {
    renderRecord()
    fireEvent.click(screen.getByRole("button", { name: "Relancer" }))

    const dialog = await screen.findByRole("alertdialog", { name: "Relancer Ateliers Brévannes ?" })
    expect(dialog).toHaveAccessibleDescription(
      /^F-2026-0128 : 4\s812,60\s€, à compta@brevannes\.example\.$/
    )
  })

  it("should not offer a reminder, nor alarm, when nothing is overdue", () => {
    const invoices = RECORD.invoices.splice(0)
    try {
      renderRecord()
    } finally {
      RECORD.invoices.push(...invoices)
    }

    expect(screen.queryByRole("button", { name: "Relancer" })).not.toBeInTheDocument()
    expect(screen.getByRole("cell", { name: "Aucune facture en 2026" })).toBeInTheDocument()
    const figures = within(screen.getByRole("group", { name: "Chiffres clés" }))
    expect(figures.getAllByText("Aucune facture")).toHaveLength(2)
  })
})

describe("FormPage", () => {
  const field = (name: string) => screen.getByLabelText(name)
  const submit = () => fireEvent.click(screen.getByRole("button", { name: "Créer le client" }))

  function fillRequired() {
    const values: Record<string, string> = {
      "Raison sociale": "Ateliers Brévannes",
      SIREN: "914 273 605",
      "Numéro et voie": "14 rue des Forges",
      "Code postal": "49100",
      Ville: "Angers",
      "E-mail": "compta@brevannes.example",
    }
    for (const [name, value] of Object.entries(values)) {
      fireEvent.change(field(name), { target: { value } })
    }
  }

  it("should put one message under each invalid field and focus the first", async () => {
    render(<FormPage />)
    submit()

    await waitFor(() => expect(field("Raison sociale")).toHaveFocus())
    expect(field("Raison sociale")).toHaveAccessibleDescription(/Indiquez la raison sociale/)
    expect(field("SIREN")).toHaveAccessibleDescription(/9 chiffres/)
    expect(field("E-mail")).toHaveAccessibleDescription(/Adresse e-mail incomplète/)
    expect(field("Téléphone (facultatif)")).toBeValid()
    expect(createSampleClientAction).not.toHaveBeenCalled()
  })

  // En `onBlur`, une valeur posée sans toucher au champ (calendrier, liste) garderait son ancienne erreur.
  it("should clear the message as soon as the value is right, without leaving the field", async () => {
    render(<FormPage />)
    fireEvent.blur(field("Raison sociale"))
    await waitFor(() => expect(field("Raison sociale")).toBeInvalid())

    fireEvent.change(field("Raison sociale"), { target: { value: "Ateliers Brévannes" } })
    await waitFor(() => expect(field("Raison sociale")).toBeValid())
  })

  it("should create the client and go back to the list", async () => {
    vi.mocked(createSampleClientAction).mockResolvedValue({ data: { name: "Ateliers Brévannes" } })
    render(<FormPage />)
    fillRequired()
    submit()

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST))
    expect(createSampleClientAction).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Ateliers Brévannes", siren: "914273605" })
    )
  })

  it("should keep the values and explain when the creation fails", async () => {
    vi.mocked(createSampleClientAction).mockResolvedValue({ error: "Ce SIREN existe déjà" })
    render(<FormPage />)
    fillRequired()
    submit()

    expect(await screen.findByRole("alert")).toHaveTextContent("Ce SIREN existe déjà")
    expect(field("Raison sociale")).toHaveValue("Ateliers Brévannes")
    expect(router.push).not.toHaveBeenCalled()
  })

  it("should keep the values when the network drops", async () => {
    vi.mocked(createSampleClientAction).mockRejectedValue(new TypeError("Failed to fetch"))
    render(<FormPage />)
    fillRequired()
    submit()

    expect(await screen.findByRole("alert")).toHaveTextContent("Création impossible. Réessayez.")
    expect(field("Raison sociale")).toHaveValue("Ateliers Brévannes")
    expect(router.push).not.toHaveBeenCalled()
  })
})

describe("OverviewPage", () => {
  it("should put what needs action first, then the figures and the monthly revenue", () => {
    render(<OverviewPage />)

    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Tableau de bord",
      "À traiter",
      "CA HT mensuel, en k€",
    ])
    expect(within(screen.getByRole("region", { name: "À traiter" })).getAllByRole("row")).toHaveLength(7)
    expect(within(screen.getByRole("group", { name: "Chiffres clés" })).getByText("18 548 €")).toBeVisible()
  })

  it("should read each bar as a month and a value", () => {
    render(<OverviewPage />)

    const bars = screen.getAllByRole("listitem")
    expect(bars).toHaveLength(12)
    expect(within(bars[0]).getByText("décembre 2025 : 88 k€")).toBeInTheDocument()
  })
})
