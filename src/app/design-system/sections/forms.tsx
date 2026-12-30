"use client"

import { useState, type ReactNode } from "react"

import { Combobox } from "@/components/combobox"
import { DatePicker } from "@/components/date-picker"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { isIsoDate } from "@/lib/utils/format"
import { Field } from "./field"
import { COUNTRIES, LONG_THEME, THEMES } from "./sample-options"
import { Section } from "./section"

const PRIORITIES = ["Basse", "Normale", "Haute", "Urgente"]

export function FormsSection() {
  return (
    <Section title="Formulaires">
      <TextFields />
      <ChoiceFields />
      <StateFields />
    </Section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">{children}</div>
    </div>
  )
}

function TextFields() {
  const [date, setDate] = useState("2026-12-02")
  const dateError = date && !isIsoDate(date) ? "Date invalide" : undefined

  return (
    <Group title="Texte et date">
      <Field id="form-name" label="Nom">
        <Input id="form-name" />
      </Field>
      <Field id="form-email" label="E-mail" error="E-mail invalide">
        <Input
          id="form-email"
          defaultValue="contact@"
          aria-invalid
          aria-describedby="form-email-error"
        />
      </Field>
      <Field id="form-message" label="Message">
        <Textarea id="form-message" />
      </Field>
      <Field id="form-date" label="Date de début" error={dateError}>
        <DatePicker
          id="form-date"
          value={date}
          onValueChange={setDate}
          aria-invalid={Boolean(dateError)}
          aria-describedby={dateError && "form-date-error"}
        />
      </Field>
    </Group>
  )
}

function ChoiceFields() {
  const [country, setCountry] = useState("")
  const [themes, setThemes] = useState(["Achats", "Formation"])
  const [scope, setScope] = useState("equipe")

  return (
    <Group title="Choix">
      <Field id="form-scope" label="Visible par">
        <ToggleGroup
          type="single"
          value={scope}
          // Radix renvoie une chaîne vide au second clic : un choix exclusif reste choisi.
          onValueChange={(next) => next && setScope(next)}
          aria-labelledby="form-scope-label"
          className="justify-start"
        >
          <ToggleGroupItem value="moi">Moi seul</ToggleGroupItem>
          <ToggleGroupItem value="equipe">Toute l&apos;équipe</ToggleGroupItem>
        </ToggleGroup>
      </Field>
      <Field id="form-priority" label="Priorité">
        <Select defaultValue="Normale">
          <SelectTrigger id="form-priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((priority) => (
              <SelectItem key={priority} value={priority}>
                {priority}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field id="form-country" label="Pays">
        <Combobox
          id="form-country"
          options={COUNTRIES}
          placeholder="Choisir un pays"
          value={country}
          onValueChange={setCountry}
        />
      </Field>
      <Field id="form-themes" label="Thèmes">
        <Combobox
          multiple
          id="form-themes"
          options={THEMES}
          placeholder="Choisir des thèmes"
          value={themes}
          onValueChange={setThemes}
        />
      </Field>
      <Field id="form-format" label="Format">
        <RadioGroup defaultValue="csv" aria-labelledby="form-format-label" className="flex gap-4">
          {["CSV", "JSON", "XML"].map((format) => (
            <Label key={format} className="flex min-h-11 items-center gap-2 font-normal md:min-h-0">
              <RadioGroupItem value={format.toLowerCase()} />
              {format}
            </Label>
          ))}
        </RadioGroup>
      </Field>
      <Field id="form-threshold" label="Seuil d'alerte">
        <Slider id="form-threshold" defaultValue={60} />
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Label className="flex min-h-11 items-center gap-2 font-normal md:min-h-0">
          <Checkbox defaultChecked />
          Inclure les archives
        </Label>
        <Label className="flex min-h-11 items-center gap-2 font-normal md:min-h-0">
          <Switch />
          Recevoir les alertes
        </Label>
        <Toggle variant="outline">En retard</Toggle>
      </div>
    </Group>
  )
}

/** Les mêmes champs quand rien ne va : erreur, désactivé, trop de choix, liste vide. */
function StateFields() {
  const [country, setCountry] = useState("")
  const [themes, setThemes] = useState([LONG_THEME, "Qualité", "Sécurité", "Achats", "Archives"])
  const countryError = country ? undefined : "Choisissez un pays"

  return (
    <Group title="États">
      <Field id="state-many" label="Cinq thèmes">
        <Combobox
          multiple
          id="state-many"
          options={THEMES}
          placeholder="Choisir des thèmes"
          value={themes}
          onValueChange={setThemes}
        />
      </Field>
      <Field id="state-error" label="Pays obligatoire" error={countryError}>
        <Combobox
          id="state-error"
          options={COUNTRIES}
          placeholder="Choisir un pays"
          value={country}
          onValueChange={setCountry}
          aria-invalid={Boolean(countryError)}
          aria-describedby={countryError && "state-error-error"}
        />
      </Field>
      <Field id="state-disabled" label="Thèmes verrouillés">
        <Combobox
          multiple
          disabled
          id="state-disabled"
          options={THEMES}
          placeholder="Choisir des thèmes"
          value={["Juridique"]}
          onValueChange={setThemes}
        />
      </Field>
      <Field id="state-empty" label="Liste vide">
        <Combobox
          id="state-empty"
          options={[]}
          placeholder="Choisir un modèle"
          value=""
          onValueChange={setCountry}
        />
      </Field>
    </Group>
  )
}
