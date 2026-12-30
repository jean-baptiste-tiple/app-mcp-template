import { cn } from "@/lib/utils/cn"

interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string
  value: React.ReactNode
  description?: string
  icon?: React.ReactNode
  /** `value` en %, signé. `positive` : bonne nouvelle, donc verte, même pour une baisse. */
  trend?: { value: number; positive: boolean }
}

export function StatCard({
  label,
  value,
  description,
  icon,
  trend,
  className,
  ...props
}: StatCardProps) {
  return (
    <div className={cn("rounded-md border bg-card px-3 py-2 text-card-foreground", className)} {...props}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        <p className="text-xl font-semibold tabular-nums">{value}</p>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium",
              trend.positive ? "text-success" : "text-destructive"
            )}
          >
            {`${trend.value > 0 ? "+" : ""}${trend.value}\u00a0%`}
          </span>
        )}
      </div>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
  )
}

interface StatGroupProps {
  /** Nom de la bande pour les lecteurs d'écran : elle n'a pas de titre visible. */
  label: string
  /** Quatre `StatCard` : deux par ligne, puis quatre dès 672 px de large. */
  children: React.ReactNode
}

/** Chiffres clés en une seule bande bordée, au lieu d'une card par chiffre. */
export function StatGroup({ label, children }: StatGroupProps) {
  return (
    <div role="group" aria-label={label} className="@container">
      {/* Le filet entre les cases est le fond du conteneur, vu à travers `gap-px`. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border @2xl:grid-cols-4 [&>*]:rounded-none [&>*]:border-0 [&>*]:bg-background">
        {children}
      </div>
    </div>
  )
}
