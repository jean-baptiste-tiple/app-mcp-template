"use client"

import { PaperPlaneTilt, PencilSimple, Plus } from "@phosphor-icons/react"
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
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const notProvided = () => toast("Exemple : écran non fourni")

/** Une adresse et un montant sortent de l'organisation : la confirmation dit lesquels. */
export function RemindButton({ client, reminder }: { client: string; reminder: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <PaperPlaneTilt aria-hidden="true" />
          Relancer
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Relancer {client} ?</AlertDialogTitle>
          <AlertDialogDescription>{reminder}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={() => toast("Exemple : aucun e-mail envoyé")}>
            Relancer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function NewInvoiceButton() {
  return (
    <Button onClick={notProvided}>
      <Plus aria-hidden="true" />
      Nouvelle facture
    </Button>
  )
}

/** Marges négatives : la cible de 36 ou 44 px n'agrandit pas la ligne du titre, et l'icône
 * s'aligne sur le bord de la section. */
export function EditButton({ label }: { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          onClick={notProvided}
          className="-my-2.5 -mr-3.5 md:-my-1.5 md:-mr-2.5"
        >
          <PencilSimple aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
