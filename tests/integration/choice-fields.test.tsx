import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"

import { Combobox } from "@/components/combobox"
import { DatePicker } from "@/components/date-picker"
import { Tag } from "@/components/tag"
import { Label } from "@/components/ui/label"

afterEach(cleanup)

// Les valeurs sont des identifiants : la recherche ne doit porter que sur les libellés.
const OPTIONS = [
  { value: "id-ci", label: "Côte d'Ivoire" },
  { value: "id-fr", label: "France" },
  { value: "id-it", label: "Italie" },
  { value: "id-ma", label: "Maroc" },
  { value: "id-se", label: "Suède" },
]

const optionLabels = () => screen.getAllByRole("option").map((option) => option.textContent)
const search = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("Rechercher"), { target: { value } })

function SingleField({ onChange = vi.fn() }: { onChange?: (value: string) => void }) {
  const [value, setValue] = useState("")
  return (
    <>
      <Label htmlFor="country">Pays</Label>
      <Combobox
        id="country"
        options={OPTIONS}
        placeholder="Choisir un pays"
        value={value}
        onValueChange={(next) => {
          setValue(next)
          onChange(next)
        }}
      />
    </>
  )
}

function MultipleField({ initial, disabled }: { initial: string[]; disabled?: boolean }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Label htmlFor="countries">Pays</Label>
      <Combobox
        multiple
        id="countries"
        options={OPTIONS}
        placeholder="Choisir des pays"
        value={value}
        onValueChange={setValue}
        disabled={disabled}
      />
    </>
  )
}
const field = () => screen.getByRole("combobox", { name: "Pays" })

describe("Combobox", () => {
  it("should open with the down arrow and still call the handler of the caller", () => {
    const onKeyDown = vi.fn()
    render(
      <Combobox
        aria-label="Pays"
        options={OPTIONS}
        placeholder="Choisir un pays"
        value=""
        onValueChange={vi.fn()}
        onKeyDown={onKeyDown}
      />
    )
    fireEvent.keyDown(field(), { key: "ArrowDown" })

    expect(onKeyDown).toHaveBeenCalledOnce()
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("should search labels without accents, then close on the choice", () => {
    const onChange = vi.fn()
    render(<SingleField onChange={onChange} />)
    expect(field()).toHaveTextContent("Choisir un pays")

    fireEvent.click(field())
    search("cote")
    expect(optionLabels()).toEqual(["Côte d'Ivoire"])
    fireEvent.click(screen.getByRole("option", { name: "Côte d'Ivoire" }))

    expect(onChange).toHaveBeenCalledWith("id-ci")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(field()).toHaveTextContent("Côte d'Ivoire")
  })

  it("should not search the technical value", () => {
    render(<SingleField />)
    fireEvent.click(field())
    search("id-")

    expect(screen.queryByRole("option")).not.toBeInTheDocument()
    expect(screen.getByText("Aucun résultat")).toBeInTheDocument()
  })

  it("should tell an empty list from an empty search", () => {
    render(<Combobox options={[]} placeholder="Choisir" value="" onValueChange={vi.fn()} />)
    fireEvent.click(screen.getByRole("combobox"))

    expect(screen.getByText("Aucun choix disponible")).toBeInTheDocument()
  })

  it("should show three tags, count the others and name them all", () => {
    render(<MultipleField initial={["id-ci", "id-fr", "id-it", "id-ma", "id-se"]} />)

    expect(screen.getAllByRole("button", { name: /^Retirer/ })).toHaveLength(3)
    expect(field()).toHaveTextContent("et 2 autres")
    expect(field()).toHaveTextContent("Maroc, Suède")
  })

  it("should stay open and keep its order while several choices are made", () => {
    render(<MultipleField initial={["id-se"]} />)
    fireEvent.click(field())
    expect(optionLabels()[0]).toBe("Suède")

    const before = optionLabels()
    fireEvent.click(screen.getByRole("option", { name: "Maroc" }))
    fireEvent.click(screen.getByRole("option", { name: "Suède" }))

    expect(optionLabels()).toEqual(before)
    expect(screen.getByRole("option", { name: "Maroc" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("option", { name: "Suède" })).toHaveAttribute("aria-checked", "false")
  })

  it("should move the focus to the next tag, then to the field", () => {
    render(<MultipleField initial={["id-fr", "id-it"]} />)

    fireEvent.click(screen.getByRole("button", { name: "Retirer France" }))
    expect(screen.getByRole("button", { name: "Retirer Italie" })).toHaveFocus()
    fireEvent.click(screen.getByRole("button", { name: "Retirer Italie" }))
    expect(field()).toHaveFocus()
    expect(field()).toHaveTextContent("Choisir des pays")
  })

  it("should not let a disabled field lose its tags", () => {
    render(<MultipleField initial={["id-fr"]} disabled />)

    expect(field()).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Retirer France" })).not.toBeInTheDocument()
  })
})

describe("Tag", () => {
  it("should keep its full label as a title", () => {
    render(<Tag label="Documentation technique et réglementaire" />)

    expect(screen.getByTitle("Documentation technique et réglementaire")).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })
})

function DateField({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Label htmlFor="start">Date de début</Label>
      <DatePicker id="start" value={value} onValueChange={setValue} />
      <output>{value}</output>
    </>
  )
}
const dateField = () => screen.getByLabelText("Date de début")
const type = (value: string) => fireEvent.change(dateField(), { target: { value } })

describe("DatePicker", () => {
  it("should store an ISO date from a typed French one", () => {
    render(<DateField />)
    type("02/12/2026")

    expect(screen.getByRole("status")).toHaveTextContent("2026-12-02")
    expect(dateField()).toHaveValue("02/12/2026")
  })

  it("should complete a short form when leaving the field, not while typing", () => {
    render(<DateField />)
    type("2/12/2026")
    expect(dateField()).toHaveValue("2/12/2026")

    fireEvent.blur(dateField())
    expect(dateField()).toHaveValue("02/12/2026")
    expect(screen.getByRole("status")).toHaveTextContent("2026-12-02")
  })

  it("should complete a short form on Enter, before the form is sent", () => {
    render(<DateField />)
    type("2/12/2026")
    fireEvent.keyDown(dateField(), { key: "Enter" })

    expect(screen.getByRole("status")).toHaveTextContent("2026-12-02")
  })

  it("should keep what was typed when the date does not exist", () => {
    render(<DateField />)
    type("31/02/2026")
    fireEvent.blur(dateField())

    expect(dateField()).toHaveValue("31/02/2026")
    expect(screen.getByRole("status")).toHaveTextContent("31/02/2026")
  })

  it("should open the calendar on the chosen month and store the clicked day", () => {
    render(<DateField initial="2026-12-02" />)
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le calendrier" }))

    const calendar = screen.getByRole("dialog", { name: "Calendrier" })
    fireEvent.click(within(calendar).getByRole("button", { name: /15 décembre 2026/ }))

    expect(dateField()).toHaveValue("15/12/2026")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
