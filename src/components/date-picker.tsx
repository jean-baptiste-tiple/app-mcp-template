"use client"

import { useState, type ComponentProps } from "react"
import { CalendarBlank } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils/cn"
import { formatShortDate, isIsoDate, parseShortDate } from "@/lib/utils/format"

type DatePickerProps = Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  /** « AAAA-MM-JJ », vide, ou le texte saisi tant qu'il n'est pas une date : `z.iso.date()` le
   * refuse et le champ affiche l'erreur. Jamais un `Date`, qui se décale d'un jour selon le fuseau. */
  value: string
  onValueChange: (value: string) => void
}

/** Saisie au clavier (« 02/12/2026 », « 2/12/2026 » ou « 02122026 ») ou dans le calendrier. */
export function DatePicker({
  value,
  onValueChange,
  onBlur,
  onKeyDown,
  className,
  disabled,
  ...input
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  // Minuit local : le calendrier raisonne en heure locale.
  const selected = isIsoDate(value) ? new Date(`${value}T00:00`) : undefined

  /** « 2/12/2026 » devient une date en quittant le champ, et sur Entrée avant l'envoi du formulaire. */
  function complete() {
    const date = parseShortDate(value)
    if (date) onValueChange(date)
  }

  function handleSelect(date: Date | undefined) {
    if (date) onValueChange(toIsoDate(date))
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverAnchor asChild>
        <div className={cn("relative w-40", className)}>
          <Input
            {...input}
            value={isIsoDate(value) ? formatShortDate(value) : value}
            onChange={(event) => {
              const text = event.target.value
              // Pendant la frappe, seule la forme complète est convertie : le texte ne bouge pas.
              onValueChange(text.length === 10 ? (parseShortDate(text) ?? text) : text)
            }}
            onBlur={(event) => {
              complete()
              onBlur?.(event)
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") complete()
              onKeyDown?.(event)
            }}
            disabled={disabled}
            inputMode="numeric"
            autoComplete="off"
            placeholder="jj/mm/aaaa"
            className="pr-11 md:pr-9"
          />
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={disabled}
              aria-label="Ouvrir le calendrier"
              className="absolute right-0 top-0 text-muted-foreground"
            >
              <CalendarBlank aria-hidden="true" />
            </Button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent align="start" aria-label="Calendrier" className="w-auto p-0">
        <Calendar
          mode="single"
          autoFocus
          selected={selected}
          defaultMonth={selected}
          onSelect={handleSelect}
          className="bg-transparent [--cell-size:--spacing(11)] md:[--cell-size:--spacing(8)]"
        />
      </PopoverContent>
    </Popover>
  )
}

function toIsoDate(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0"))
  return `${date.getFullYear()}-${month}-${day}`
}
