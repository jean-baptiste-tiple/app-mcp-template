"use client"

import { useActionState } from "react"
import { useFormStatus } from "react-dom"
import { Key } from "@phosphor-icons/react"

import { CopyButton } from "@/components/copy-button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createApiKeyAction, type ApiKeyActionState } from "@/lib/actions/api-keys"

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className="w-full sm:w-auto">
      <Key aria-hidden="true" />
      {pending ? "Création…" : "Créer la clé"}
    </Button>
  )
}

/** Création d'une clé : la clé entière s'affiche une seule fois, sous le formulaire. */
export function ApiKeyCreateForm() {
  const [state, action] = useActionState<ApiKeyActionState, FormData>(createApiKeyAction, { status: "idle" })

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-2">
        <Label htmlFor="api-key-name">Nom de la clé</Label>
        {/* Sous `sm` : champ et bouton empilés, bouton pleine largeur ; au-dessus, sur une ligne. */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="api-key-name"
            name="name"
            required
            maxLength={80}
            autoComplete="off"
            className="sm:flex-1"
            aria-describedby={state.status === "error" ? "api-key-error" : "api-key-help"}
            aria-invalid={state.status === "error"}
          />
          <SubmitButton />
        </div>
        {state.status === "error" ? (
          <p id="api-key-error" role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : (
          <p id="api-key-help" className="text-sm text-muted-foreground">
            L&apos;outil qui l&apos;utilisera, par exemple « Oto ».
          </p>
        )}
      </form>

      {state.status === "created" ? (
        <Alert role="status">
          <Key aria-hidden="true" />
          <AlertTitle>Clé « {state.name} » créée</AlertTitle>
          {/* min-w-0 : la colonne `1fr` de l'Alert ne doit pas s'élargir à la longueur de la clé (375 px). */}
          <AlertDescription className="min-w-0 justify-items-stretch gap-3">
            <p>Copiez-la maintenant : elle ne sera plus jamais affichée.</p>
            <div className="flex min-w-0 items-center gap-2 rounded-md border bg-muted px-3 py-2">
              <code className="min-w-0 flex-1 break-all text-sm text-foreground">{state.key}</code>
              <CopyButton value={state.key} label="Copier" />
            </div>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
