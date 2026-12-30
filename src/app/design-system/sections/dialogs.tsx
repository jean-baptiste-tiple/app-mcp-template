"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"

import { Combobox } from "@/components/combobox"
import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "./field"
import { COUNTRIES, LONG_THEME, THEMES } from "./sample-options"

/** Formulaire court dans un dialogue : Entrée envoie, le pied reste à l'écran. */
function FormDialog({
  trigger,
  title,
  children,
}: {
  trigger: ReactNode
  title: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setOpen(false)
    toast("Exemple : rien n'est enregistré")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-3">{children}</DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Annuler
              </Button>
            </DialogClose>
            <Button type="submit">Enregistrer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RenameDialog({ trigger }: { trigger: ReactNode }) {
  return (
    <FormDialog trigger={trigger} title="Renommer">
      <Field id="dialog-rename" label="Nom">
        <Input id="dialog-rename" defaultValue="rapport-01.csv" />
      </Field>
    </FormDialog>
  )
}

const TEXT_FIELDS = [
  ["dialog-name", "Nom", "Rapport annuel"],
  ["dialog-reference", "Référence", "RA-2026"],
  ["dialog-owner", "Responsable", "Inès Belkhir"],
  ["dialog-street", "Adresse", "14 rue des Tanneurs"],
  ["dialog-city", "Ville", "Angers"],
  ["dialog-email", "E-mail", "contact@exemple.fr"],
] as const

/** Plus haut que l'écran, avec des listes et un calendrier qui s'ouvrent par-dessus. */
export function EditDialog({ trigger }: { trigger: ReactNode }) {
  const [country, setCountry] = useState("France")
  const [themes, setThemes] = useState([LONG_THEME, "Logistique"])
  const [start, setStart] = useState("2026-12-02")

  return (
    <FormDialog trigger={trigger} title="Modifier la fiche">
      {TEXT_FIELDS.map(([id, label, value]) => (
        <Field key={id} id={id} label={label}>
          <Input id={id} defaultValue={value} />
        </Field>
      ))}
      <Field id="dialog-country" label="Pays">
        <Combobox
          id="dialog-country"
          options={COUNTRIES}
          placeholder="Choisir un pays"
          value={country}
          onValueChange={setCountry}
        />
      </Field>
      <Field id="dialog-themes" label="Thèmes">
        <Combobox
          multiple
          id="dialog-themes"
          options={THEMES}
          placeholder="Choisir des thèmes"
          value={themes}
          onValueChange={setThemes}
        />
      </Field>
      <Field id="dialog-start" label="Date de début">
        <DatePicker id="dialog-start" value={start} onValueChange={setStart} />
      </Field>
      <Field id="dialog-notes" label="Notes">
        <Textarea id="dialog-notes" />
      </Field>
    </FormDialog>
  )
}
