import Link from "next/link"

import { ThemeToggle } from "@/components/theme-toggle"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"

import { ColorsSection, TypographySection, SpacingRadiusSection } from "./sections/foundations"
import { BadgesSection } from "./sections/badges"
import { ButtonsSection } from "./sections/controls"
import { FormsSection } from "./sections/forms"
import { CardsSection, ScrollAreaSection, StatCardsSection } from "./sections/data-display"
import { TableSection, AvatarsSection } from "./sections/tables"
import { AlertsSection, EmptyStateSection, FeedbackSection } from "./sections/feedback"
import { AccordionSection, BreadcrumbSection, TabsSection } from "./sections/navigation"
import { OverlaysSection } from "./sections/overlays"
import { Section } from "./sections/section"

const REFERENCE_SCREENS = [
  { href: "/design-system/liste", label: "Liste" },
  { href: "/design-system/fiche", label: "Fiche" },
  { href: "/design-system/formulaire", label: "Formulaire" },
  { href: "/design-system/tableau-de-bord", label: "Tableau de bord" },
]

export default function DesignSystemPage() {
  return (
    // Cible du lien d'évitement du root layout (hors du route group, pas de sidebar ici).
    <main id="main-content">
      <PageContainer
        heading="Design System"
        description="La marque et la densité se règlent dans le bloc « THÈME PROJET » de globals.css."
        actions={<ThemeToggle />}
      >
        <div className="space-y-12">
          <Section title="Écrans de référence">
            <nav aria-label="Écrans de référence" className="flex flex-wrap gap-2">
              {REFERENCE_SCREENS.map(({ href, label }) => (
                <Button key={href} variant="outline" asChild>
                  <Link href={href}>{label}</Link>
                </Button>
              ))}
            </nav>
          </Section>
          <ColorsSection />
          <TypographySection />
          <SpacingRadiusSection />
          <ButtonsSection />
          <BadgesSection />
          <FormsSection />
          <OverlaysSection />
          <CardsSection />
          <StatCardsSection />
          <TableSection />
          <AvatarsSection />
          <ScrollAreaSection />
          <AlertsSection />
          <FeedbackSection />
          <BreadcrumbSection />
          <TabsSection />
          <AccordionSection />
          <EmptyStateSection />
        </div>
      </PageContainer>
    </main>
  )
}
