"use client"

import { useState, useTransition } from "react"
import { Prohibit } from "@phosphor-icons/react"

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
import { revokeApiKeyAction } from "@/lib/actions/api-keys"

/** Révocation d'une clé, confirmée : irréversible, l'outil qui l'utilise est refusé dès l'appel suivant. */
export function ApiKeyRevokeButton({ id, name }: { id: string; name: string }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function revoke() {
    startTransition(async () => {
      const formData = new FormData()
      formData.set("id", id)
      const result = await revokeApiKeyAction(formData)
      setError(result.error ?? null)
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending} aria-busy={isPending} className="min-h-11 sm:min-h-8">
            <Prohibit aria-hidden="true" />
            Révoquer
            <span className="sr-only"> la clé {name}</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Révoquer la clé « {name} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              L&apos;outil qui l&apos;utilise sera refusé dès son prochain appel. Une clé révoquée ne se
              réactive pas : il faudra en créer une autre.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={revoke} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Révoquer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
