import { Gear } from "@phosphor-icons/react/dist/ssr"

import { DataTable, type Column } from "@/components/data-table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Section } from "./section"

type Member = { name: string; email: string; role: string; suspended: boolean }

const MEMBERS: Member[] = [
  { name: "Maëlle Quintrec", email: "maelle.quintrec@exemple.fr", role: "Administration", suspended: false },
  { name: "Bastien Orsoni", email: "b.orsoni@exemple.fr", role: "Membre", suspended: false },
  { name: "Clémence Vautrin", email: "clemence.vautrin@exemple.fr", role: "Membre", suspended: true },
]

const MEMBER_COLUMNS: Column<Member>[] = [
  {
    key: "name",
    header: "Nom",
    width: "fill",
    // Seule l'exception porte un badge : rien sur les comptes actifs.
    render: (member) => (
      <span className="font-medium">
        {member.name} {member.suspended && <Badge variant="outline">Suspendu</Badge>}
      </span>
    ),
  },
  { key: "email", header: "E-mail", width: "fill", hideBelow: "xl" },
  { key: "role", header: "Rôle", hideBelow: "md" },
  {
    key: "actions",
    header: "Actions",
    align: "right",
    render: (member) => (
      <Button variant="ghost" size="icon" aria-label={`Paramètres de ${member.name}`} className="-my-3 md:-my-2">
        <Gear aria-hidden="true" />
      </Button>
    ),
  },
]

export function TableSection() {
  return (
    <Section title="Tableau">
      <DataTable columns={MEMBER_COLUMNS} data={MEMBERS} />
    </Section>
  )
}

export function AvatarsSection() {
  return (
    <Section title="Avatars">
      <div className="flex items-center gap-4">
        <Avatar>
          <AvatarImage src="https://github.com/shadcn.png" alt="Avatar" />
          <AvatarFallback>CN</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>MQ</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>BO</AvatarFallback>
        </Avatar>
        <Avatar className="h-12 w-12">
          <AvatarFallback className="text-lg">JB</AvatarFallback>
        </Avatar>
      </div>
    </Section>
  )
}
