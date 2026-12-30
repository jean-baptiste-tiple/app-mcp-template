import { CreditCard, FileText, Users } from "@phosphor-icons/react/dist/ssr"

import { Button } from "@/components/ui/button"
import { StatCard, StatGroup } from "@/components/stat-card"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { COUNTRIES } from "./sample-options"
import { Section } from "./section"

export function CardsSection() {
  return (
    <Section title="Cards">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
            <CardDescription>Description de la card avec du contexte.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Contenu de la card. Les cards sont utilisées pour grouper des informations liées.
            </p>
          </CardContent>
          <CardFooter>
            <Button size="sm">Action</Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
              Facturation
            </CardTitle>
            <CardDescription>Gérer votre abonnement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-semibold">49 € par mois</div>
            <p className="text-xs text-muted-foreground">Plan Professionnel</p>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" size="sm">
              Changer
            </Button>
            <Button size="sm">Renouveler</Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { text: "Nouveau commentaire", time: "2 min" },
              { text: "Déploiement réussi", time: "1 h" },
              { text: "Invitation acceptée", time: "3 h" },
            ].map((n, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span>{n.text}</span>
                <span className="text-xs text-muted-foreground">{n.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}

export function StatCardsSection() {
  return (
    <Section title="Chiffres clés">
      <StatGroup label="Chiffres clés">
        <StatCard
          label="Demandes reçues"
          value="1 284"
          trend={{ value: 12, positive: true }}
          icon={<FileText className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard label="En attente" value="23" description="dont 4 depuis plus de 7 jours" />
        <StatCard label="Délai moyen" value="2,6 jours" description="3 % de moins sur un an" />
        <StatCard label="Membres" value="47" icon={<Users className="h-4 w-4" aria-hidden="true" />} />
      </StatGroup>
    </Section>
  )
}

export function ScrollAreaSection() {
  return (
    <Section title="Zone défilante">
      <ScrollArea className="h-40 max-w-xs rounded-md border">
        <ul className="px-3 py-2 text-sm leading-6">
          {COUNTRIES.map(({ value, label }) => (
            <li key={value}>{label}</li>
          ))}
        </ul>
      </ScrollArea>
    </Section>
  )
}
