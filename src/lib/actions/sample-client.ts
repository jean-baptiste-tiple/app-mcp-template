"use server"

import { sampleClientSchema } from "@/lib/schemas/sample-client"

/** Action du formulaire de référence : valide, n'enregistre rien. Une vraie action commence par
 * l'authentification et finit par `revalidatePath` (api-patterns.md). */
export async function createSampleClientAction(
  input: unknown
): Promise<{ data: { name: string }; error?: never } | { data?: never; error: string }> {
  const parsed = sampleClientSchema.safeParse(input)
  if (!parsed.success) return { error: "Création impossible. Réessayez." }
  return { data: { name: parsed.data.name } }
}
