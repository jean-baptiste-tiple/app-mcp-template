import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CommandDialog, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

afterEach(cleanup)

const closeWithEscape = () =>
  // `activeElement` est toujours défini ici : un dialogue ouvert prend le focus.
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" })

function CommandExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Aller à</button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Aller à">
        <CommandInput placeholder="Aller à" />
        <CommandList>
          <CommandItem>Clients</CommandItem>
        </CommandList>
      </CommandDialog>
    </>
  )
}

function MenuExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => setOpen(true)}>Supprimer</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent aria-describedby={undefined}>
          <AlertDialogTitle>Supprimer ?</AlertDialogTitle>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// Ouvert par état, Radix n'a pas de déclencheur à qui rendre le focus : il partait sur `body`.
describe("focus after an overlay opened by state", () => {
  it("should go back to the button that opened it", async () => {
    render(<CommandExample />)
    const opener = screen.getByRole("button", { name: "Aller à" })
    opener.focus()
    fireEvent.click(opener)
    await waitFor(() => expect(screen.getByPlaceholderText("Aller à")).toHaveFocus())

    closeWithEscape()
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it("should go back to the menu button when a menu entry opened it", async () => {
    render(<MenuExample />)
    const trigger = screen.getByRole("button", { name: "Actions" })
    trigger.focus()
    fireEvent.keyDown(trigger, { key: "Enter" })
    fireEvent.click(await screen.findByRole("menuitem", { name: "Supprimer" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Annuler" })).toHaveFocus())

    closeWithEscape()
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
