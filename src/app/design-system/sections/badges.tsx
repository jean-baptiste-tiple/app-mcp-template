"use client"

import { useState } from "react"

import { Tag } from "@/components/tag"
import { Badge } from "@/components/ui/badge"
import { LONG_THEME } from "./sample-options"
import { Section } from "./section"

/** Badge : un état, posé par le système. Tag : un classement, posé par l'utilisateur. */
export function BadgesSection() {
  const [tags, setTags] = useState(["Formation", "Logistique", LONG_THEME])

  return (
    <Section title="Badges et tags">
      <div className="flex flex-wrap gap-2">
        <Badge>Nouveau</Badge>
        <Badge variant="secondary">Brouillon</Badge>
        <Badge variant="outline">Archivé</Badge>
        <Badge variant="success">Actif</Badge>
        <Badge variant="warning">À vérifier</Badge>
        <Badge variant="destructive">Bloqué</Badge>
      </div>
      <div className="flex flex-wrap gap-5 md:gap-2">
        <Tag label="Juridique" />
        {tags.map((tag) => (
          <Tag
            key={tag}
            label={tag}
            onRemove={() => setTags((current) => current.filter((item) => item !== tag))}
          />
        ))}
      </div>
    </Section>
  )
}
