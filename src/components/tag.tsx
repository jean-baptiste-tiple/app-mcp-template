import { X } from "@phosphor-icons/react/dist/ssr"

import { cn } from "@/lib/utils/cn"

type TagProps = {
  label: string
  /** Absent : étiquette en lecture seule, sans croix. */
  onRemove?: () => void
  className?: string
}

/** Classement posé par l'utilisateur, plusieurs par objet, toujours neutre. Un état posé par le
 * système est un `Badge`. */
export function Tag({ label, onRemove, className }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 max-w-48 items-center rounded-sm border bg-secondary text-sm text-secondary-foreground md:h-6",
        className
      )}
    >
      <span className={cn("truncate pl-2", !onRemove && "pr-2")} title={label}>
        {label}
      </span>
      {onRemove && (
        // Le pseudo-élément porte la zone tactile à 44 px sans grossir la croix.
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Retirer ${label}`}
          className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-muted-foreground after:absolute after:-inset-1.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-6 md:after:hidden"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  )
}
