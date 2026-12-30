import type { ReactNode } from "react"

import { Label } from "@/components/ui/label"

type FieldProps = {
  id: string
  label: string
  error?: string
  children: ReactNode
}

/** Champ d'exemple hors react-hook-form : un écran réel utilise `FormField`. */
export function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id} id={`${id}-label`}>
        {label}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
