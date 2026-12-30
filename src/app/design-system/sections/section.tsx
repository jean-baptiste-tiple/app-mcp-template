import * as React from "react"

import { Separator } from "@/components/ui/separator"

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <Separator />
      {children}
    </section>
  )
}
