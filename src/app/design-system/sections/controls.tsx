import { Envelope, Plus } from "@phosphor-icons/react/dist/ssr"

import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { DeleteIcon } from "@/components/ui/delete"
import { SettingsIcon } from "@/components/ui/settings"
import { Section } from "./section"

export function ButtonsSection() {
  return (
    <Section title="Buttons">
      <div className="flex flex-wrap items-center gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="link">Link</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Small</Button>
        <Button size="default">Default</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" aria-label="Ajouter">
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled>Disabled</Button>
        <Button>
          <Envelope className="mr-2 h-4 w-4" aria-hidden="true" />
          Avec icône
        </Button>
      </div>
      <h3 className="mt-6 text-sm font-medium text-muted-foreground">Copier (CopyButton)</h3>
      <div className="flex flex-wrap items-center gap-3">
        <CopyButton value="pnpm install" label="Copier la commande" />
        <CopyButton value="https://exemple.fr/api/mcp" size="icon" />
      </div>
      <h3 className="mt-6 text-sm font-medium text-muted-foreground">
        Icônes animées (lucide-animated)
      </h3>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="icon" aria-label="Supprimer">
          <DeleteIcon aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon" aria-label="Paramètres">
          <SettingsIcon aria-hidden="true" />
        </Button>
      </div>
    </Section>
  )
}
