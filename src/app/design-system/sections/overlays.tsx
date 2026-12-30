"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import {
  Copy,
  DownloadSimple,
  MagnifyingGlass,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { DialogBody } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EditDialog, RenameDialog } from "./dialogs"
import { COUNTRIES, THEMES } from "./sample-options"
import { Section } from "./section"

const FILES = Array.from({ length: 15 }, (_, i) => `rapport-${String(i + 1).padStart(2, "0")}.csv`)
const COLUMNS = [
  "Nom",
  "Référence",
  "Responsable",
  "Priorité",
  "Statut",
  "Thème",
  "Pays",
  "Ville",
  "Date de début",
  "Date de fin",
  "Montant",
  "Dernière modification",
]
const EVENTS = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  label: ["Fiche modifiée", "Fichier ajouté", "Accès accordé"][i % 3],
  time: `${String(18 - Math.floor(i / 4)).padStart(2, "0")}:${String(45 - (i % 4) * 15).padStart(2, "0")}`,
}))

/** Une ligne par surface : un exemple court, un exemple trop long pour l'écran. */
export function OverlaysSection() {
  return (
    <Section title="Overlays">
      <ul className="max-w-2xl divide-y rounded-md border">
        <Row name="Tooltip">
          <TooltipExamples />
        </Row>
        <Row name="Popover">
          <PopoverExamples />
        </Row>
        <Row name="DropdownMenu">
          <MenuExamples />
        </Row>
        <Row name="Dialog">
          <RenameDialog trigger={<Trigger size="court" surface="Dialog" />} />
          <EditDialog trigger={<Trigger size="long" surface="Dialog" />} />
        </Row>
        <Row name="AlertDialog">
          <ConfirmExamples />
        </Row>
        <Row name="Sheet">
          <SheetExamples />
        </Row>
        <Row name="CommandDialog">
          <CommandExample />
        </Row>
        <Row name="Toast">
          <Button variant="outline" onClick={() => toast("Lien copié")}>
            Neutre
          </Button>
          <Button variant="outline" onClick={() => toast.success("Fiche enregistrée")}>
            Succès
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.error("Import impossible", { description: "La colonne « Référence » manque." })
            }
          >
            Erreur
          </Button>
        </Row>
      </ul>
    </Section>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
      <h3 className="text-sm">{name}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  )
}

/** Les props restantes sont celles que Radix passe à son déclencheur (`asChild`). */
function Trigger({
  size,
  surface,
  ...props
}: Omit<ComponentProps<typeof Button>, "size"> & { size: "court" | "long"; surface: string }) {
  return (
    <Button variant="outline" {...props}>
      {size === "court" ? "Court" : "Long"}
      <span className="sr-only"> : {surface}</span>
    </Button>
  )
}

function TooltipExamples() {
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Rechercher">
            <MagnifyingGlass aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Rechercher</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Trigger size="long" surface="Tooltip" />
        </TooltipTrigger>
        <TooltipContent>
          Les fichiers de plus de 90 jours sont archivés, puis supprimés au bout d&apos;un an.
        </TooltipContent>
      </Tooltip>
    </>
  )
}

function PopoverExamples() {
  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Trigger size="court" surface="Popover" />
        </PopoverTrigger>
        <PopoverContent align="end" aria-label="Affichage" className="px-3 py-1">
          {["Afficher les archives", "Regrouper par mois"].map((setting) => (
            <Label
              key={setting}
              className="flex min-h-11 items-center justify-between gap-3 font-normal md:min-h-9"
            >
              {setting}
              <Switch />
            </Label>
          ))}
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <Trigger size="long" surface="Popover" />
        </PopoverTrigger>
        <PopoverContent align="end" aria-label="Colonnes" className="w-56 p-2">
          {COLUMNS.map((column) => (
            <Label
              key={column}
              className="flex min-h-11 items-center gap-2 px-2 font-normal md:min-h-8"
            >
              <Checkbox defaultChecked />
              {column}
            </Label>
          ))}
        </PopoverContent>
      </Popover>
    </>
  )
}

function MenuExamples() {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Trigger size="court" surface="DropdownMenu" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>
            <PencilSimple aria-hidden="true" />
            Renommer
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Copy aria-hidden="true" />
            Dupliquer
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <DownloadSimple aria-hidden="true" />
              Exporter en
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {["CSV", "JSON", "Tableur avec les archives"].map((format) => (
                <DropdownMenuItem key={format}>{format}</DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => setConfirming(true)}
          >
            <Trash aria-hidden="true" />
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Hors du menu, qui se démonte à la sélection. */}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <DeleteFileContent />
      </AlertDialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Trigger size="long" surface="DropdownMenu" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {COUNTRIES.slice(0, 19).map(({ value, label }) => (
            <DropdownMenuItem key={value}>{label}</DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive">
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

function ConfirmExamples() {
  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Trigger size="court" surface="AlertDialog" />
        </AlertDialogTrigger>
        <DeleteFileContent />
      </AlertDialog>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Trigger size="long" surface="AlertDialog" />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer {FILES.length} fichiers ?</AlertDialogTitle>
            <AlertDialogDescription>Ils seront supprimés définitivement.</AlertDialogDescription>
          </AlertDialogHeader>
          <DialogBody tabIndex={0} role="group" aria-label="Fichiers à supprimer">
            <ul className="space-y-1 text-sm">
              {FILES.map((file) => (
                <li key={file}>{file}</li>
              ))}
            </ul>
          </DialogBody>
          <ConfirmFooter label={`Supprimer ${FILES.length} fichiers`} />
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function DeleteFileContent() {
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Supprimer ce fichier ?</AlertDialogTitle>
        <AlertDialogDescription>{FILES[0]} sera supprimé définitivement.</AlertDialogDescription>
      </AlertDialogHeader>
      <ConfirmFooter label="Supprimer" />
    </AlertDialogContent>
  )
}

function ConfirmFooter({ label }: { label: string }) {
  return (
    <AlertDialogFooter>
      <AlertDialogCancel>Annuler</AlertDialogCancel>
      <AlertDialogAction
        className={buttonVariants({ variant: "destructive" })}
        onClick={() => toast("Exemple : rien n'est supprimé")}
      >
        {label}
      </AlertDialogAction>
    </AlertDialogFooter>
  )
}

function SheetExamples() {
  return (
    <>
      <Sheet>
        <SheetTrigger asChild>
          <Trigger size="court" surface="Sheet" />
        </SheetTrigger>
        <SheetContent aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>Détails</SheetTitle>
          </SheetHeader>
          <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
            {[
              ["Nom", FILES[0]],
              ["Taille", "48 ko"],
              ["Ajouté le", "02/12/2026"],
              ["Thème", "Logistique"],
            ].map(([term, detail]) => (
              <div key={term} className="contents">
                <dt className="text-muted-foreground">{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </SheetContent>
      </Sheet>
      <Sheet>
        <SheetTrigger asChild>
          <Trigger size="long" surface="Sheet" />
        </SheetTrigger>
        <SheetContent className="sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Historique</SheetTitle>
            <SheetDescription>{EVENTS.length} événements aujourd&apos;hui</SheetDescription>
          </SheetHeader>
          <SheetBody tabIndex={0} role="group" aria-label="Événements" className="py-0">
            <ul className="divide-y text-sm">
              {EVENTS.map(({ id, label, time }) => (
                <li key={id} className="flex justify-between gap-3 py-2">
                  {label}
                  <span className="tabular-nums text-muted-foreground">{time}</span>
                </li>
              ))}
            </ul>
          </SheetBody>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Fermer</Button>
            </SheetClose>
            <Button onClick={() => toast("Exemple : aucun fichier créé")}>
              <DownloadSimple aria-hidden="true" />
              Exporter
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}

function CommandExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Trigger size="long" surface="CommandDialog" onClick={() => setOpen(true)} />
      <CommandDialog open={open} onOpenChange={setOpen} title="Aller à">
        <CommandInput placeholder="Aller à" />
        <CommandList>
          <CommandEmpty>Aucun résultat</CommandEmpty>
          {[
            { heading: "Thèmes", options: THEMES },
            { heading: "Pays", options: COUNTRIES },
          ].map(({ heading, options }) => (
            <CommandGroup key={heading} heading={heading}>
              {options.map(({ value, label }) => (
                <CommandItem key={value} onSelect={() => setOpen(false)}>
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  )
}
