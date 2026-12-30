"use client"

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEventHandler } from "react"
import { CaretDown, Check } from "@phosphor-icons/react"

import { Tag } from "@/components/tag"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils/cn"
import { matchesSearch } from "@/lib/utils/search"

export type ComboboxOption = { value: string; label: string }

// `id`, `aria-invalid` et `aria-describedby` posés par `FormControl` arrivent dans `button`.
type BaseProps = Omit<ComponentProps<"button">, "value" | "onChange" | "children"> & {
  options: readonly ComboboxOption[]
  /** Ce qu'on choisit : « Choisir un pays ». */
  placeholder: string
}
type SingleProps = BaseProps & {
  multiple?: false
  /** Chaîne vide : rien de choisi. */
  value: string
  onValueChange: (value: string) => void
}
type MultipleProps = BaseProps & {
  multiple: true
  value: readonly string[]
  onValueChange: (value: string[]) => void
}

const MAX_TAGS = 3

/** Même cadre que `Input` et `SelectTrigger`. */
const FIELD =
  "flex min-h-11 w-full items-center gap-2 rounded-md border border-input bg-transparent text-base shadow-sm md:min-h-9 md:text-sm"

/** Liste avec recherche, à partir de 8 choix (en dessous : `Select`). La recherche ignore accents
 * et casse. Au-delà de quelques milliers d'options, filtrer côté serveur. */
export function Combobox(props: SingleProps | MultipleProps) {
  return props.multiple ? <MultipleCombobox {...props} /> : <SingleCombobox {...props} />
}

function SingleCombobox({
  options,
  placeholder,
  value,
  onValueChange,
  multiple,
  className,
  ...button
}: SingleProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  const selected = options.find((option) => option.value === value)

  return (
    // `modal` : dans un Dialog, la molette ne défile pas dans un popover non modal.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          className={cn(
            FIELD,
            "justify-between px-3 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
            className
          )}
          {...button}
          onKeyDown={openOnArrowDown(setOpen, button.onKeyDown)}
        >
          <span
            className={cn("truncate", !selected && "text-muted-foreground")}
            title={selected?.label}
          >
            {selected?.label ?? placeholder}
          </span>
          <CaretDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <OptionList
        id={listId}
        options={options}
        selected={value ? [value] : []}
        multiple={multiple}
        onSelect={(next) => {
          onValueChange(next)
          setOpen(false)
        }}
      />
    </Popover>
  )
}

function MultipleCombobox({
  options,
  placeholder,
  value,
  onValueChange,
  multiple,
  className,
  ...button
}: MultipleProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  // Choix en tête de liste, figés à l'ouverture : une entrée ne bouge pas sous le doigt.
  const [pinned, setPinned] = useState<readonly string[]>([])
  const frame = useRef<HTMLDivElement>(null)

  const selected = value.flatMap((item) => options.filter((option) => option.value === item))
  const hidden = selected.length - MAX_TAGS
  const ordered = [...options].sort(
    (a, b) => Number(pinned.includes(b.value)) - Number(pinned.includes(a.value))
  )

  function handleOpenChange(next: boolean) {
    if (next) setPinned(value)
    setOpen(next)
  }

  function toggle(item: string) {
    onValueChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item])
  }

  /** Le focus passe au tag suivant, sinon au précédent, sinon au bouton du champ. */
  function removeTag(item: string, index: number) {
    const buttons = Array.from(frame.current?.querySelectorAll("button") ?? [])
    const neighbour = index + 1 < Math.min(selected.length, MAX_TAGS) ? index + 1 : index - 1
    const target = buttons[neighbour] ?? buttons.at(-1)
    target?.focus()
    toggle(item)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverAnchor asChild>
        <div
          ref={frame}
          className={cn(
            FIELD,
            "flex-wrap gap-x-4 gap-y-5 py-1 pl-1 has-[[role=combobox]:focus-visible]:ring-1 has-[[role=combobox]:focus-visible]:ring-ring has-[[role=combobox][aria-invalid=true]]:border-destructive has-[[role=combobox]:disabled]:bg-muted md:gap-1",
            className
          )}
        >
          {selected.slice(0, MAX_TAGS).map((option, index) => (
            <Tag
              key={option.value}
              label={option.label}
              onRemove={button.disabled ? undefined : () => removeTag(option.value, index)}
            />
          ))}
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              className="relative flex h-8 flex-1 items-center justify-between gap-2 pl-2 pr-3 text-left after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-none disabled:cursor-not-allowed md:h-6 md:after:hidden"
              {...button}
              onKeyDown={openOnArrowDown(handleOpenChange, button.onKeyDown)}
            >
              {selected.length > 0 && (
                <span className="sr-only">{selected.map((option) => option.label).join(", ")}</span>
              )}
              <span
                className="truncate text-muted-foreground"
                aria-hidden={selected.length > 0 || undefined}
              >
                {selected.length === 0 && placeholder}
                {hidden > 0 && `et ${hidden} ${hidden > 1 ? "autres" : "autre"}`}
              </span>
              <CaretDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
            </button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <OptionList
        id={listId}
        options={ordered}
        selected={value}
        multiple={multiple}
        onSelect={toggle}
      />
    </Popover>
  )
}

type OptionListProps = {
  options: readonly ComboboxOption[]
  selected: readonly string[]
  multiple?: boolean
  onSelect: (value: string) => void
}

function OptionList({ id, ...list }: OptionListProps & { id: string }) {
  return (
    <PopoverContent
      id={id}
      align="start"
      aria-label="Choix"
      className="flex w-(--radix-popover-trigger-width) min-w-64 flex-col overflow-hidden p-0"
    >
      <Options {...list} />
    </PopoverContent>
  )
}

function Options({ options, selected, multiple, onSelect }: OptionListProps) {
  const list = useRef<HTMLDivElement>(null)

  // La hauteur disponible n'est connue qu'une fois la liste placée, et change avec le clavier
  // virtuel : l'entrée courante est ramenée à l'écran à chaque changement de taille.
  useEffect(() => {
    if (!list.current) return
    const observer = new ResizeObserver(([entry]) =>
      entry?.target.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" })
    )
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [])

  return (
    // Recherche sur le libellé seul : une valeur technique (UUID) ne doit rien faire remonter.
    <Command
      label="Rechercher"
      defaultValue={selected[0]}
      filter={(_, search, keywords) => (matchesSearch(keywords?.join(" ") ?? "", search) ? 1 : 0)}
    >
      <CommandInput placeholder="Rechercher" />
      <CommandList ref={list} aria-multiselectable={multiple}>
        <CommandEmpty>
          {options.length > 0 ? "Aucun résultat" : "Aucun choix disponible"}
        </CommandEmpty>
        <CommandGroup>
          {options.map((option) => {
            const isSelected = selected.includes(option.value)
            return (
              <CommandItem
                key={option.value}
                value={option.value}
                keywords={[option.label]}
                aria-checked={isSelected}
                onSelect={() => onSelect(option.value)}
              >
                {option.label}
                <Check className={cn("ml-auto", !isSelected && "invisible")} aria-hidden="true" />
              </CommandItem>
            )
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  )
}

function openOnArrowDown(
  open: (next: boolean) => void,
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>
): KeyboardEventHandler<HTMLButtonElement> {
  return (event) => {
    onKeyDown?.(event)
    if (event.key !== "ArrowDown") return
    event.preventDefault()
    open(true)
  }
}
