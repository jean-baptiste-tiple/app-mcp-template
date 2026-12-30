import { useId } from "react"

import { cn } from "@/lib/utils/cn"

interface PageSectionProps {
  heading: string
  /** Geste sur la section, à droite du titre (icône avec infobulle, lien). */
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}

/** Section d'une page : titre `h2`, sans phrase d'introduction ni card autour. */
export function PageSection({ heading, action, className, children }: PageSectionProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 id={id} className="text-base font-semibold">
          {heading}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
