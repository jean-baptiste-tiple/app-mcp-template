interface MonthlyBarsProps {
  /** `month` : premier jour du mois, en ISO. */
  data: { month: string; value: number }[]
  unit: string
}

const shortMonth = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" })
const fullMonth = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" })

/** Une série, douze valeurs : chaque barre porte son chiffre, donc ni axe, ni grille, ni infobulle. */
export function MonthlyBars({ data, unit }: MonthlyBarsProps) {
  const max = Math.max(...data.map((item) => item.value))

  return (
    <div className="@container">
      <ol className="flex text-xs">
        {data.map(({ month, value }) => {
          const date = new Date(month)
          const label = shortMonth.format(date)
          return (
            <li key={month} className="min-w-0 flex-1">
              <span className="sr-only">
                {fullMonth.format(date)} : {value} {unit}
              </span>
              <div aria-hidden="true" className="text-center">
                <div className="flex h-36 flex-col items-center justify-end border-b">
                  <span className="tabular-nums">{value}</span>
                  {/* `shrink-0` : flex écraserait les plus hautes à la même hauteur. */}
                  <div
                    className="mt-1 w-3/5 max-w-6 shrink-0 rounded-t-sm bg-muted-foreground"
                    style={{ height: `${(value / max) * 7.5}rem` }}
                  />
                </div>
                <span className="mt-1 block text-muted-foreground @2xl:hidden">
                  {label.charAt(0).toUpperCase()}
                </span>
                <span className="mt-1 hidden text-muted-foreground @2xl:block">{label}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
