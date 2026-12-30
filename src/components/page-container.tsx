import Link from "next/link"
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr"

import { cn } from "@/lib/utils/cn"

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  heading?: string
  /** Seulement si elle apprend quelque chose que le titre ne dit pas. */
  description?: string
  /** Lien vers la liste d'où l'on vient (fiche, formulaire). */
  back?: { href: string; label: string }
  /** Actions de la page, à droite du titre : une primaire au plus. */
  actions?: React.ReactNode
}

export function PageContainer({
  heading,
  description,
  back,
  actions,
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <div className={cn("mx-auto w-full max-w-(--page-width) px-4 py-4 sm:px-6 sm:py-5", className)} {...props}>
      {back && (
        <Link
          href={back.href}
          className="-ml-1 mb-1 inline-flex items-center gap-1 rounded-sm px-1 py-3 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:py-0.5"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      {(heading || description || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            {heading && (
              <h1 className="text-xl font-semibold tracking-tight text-foreground">{heading}</h1>
            )}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
}
