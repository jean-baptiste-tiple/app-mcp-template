"use client"

import { useTransition } from "react"
import { unstable_rethrow, useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus } from "@phosphor-icons/react"
import { useForm, type Control } from "react-hook-form"
import { toast } from "sonner"

import { PageSection } from "@/components/page-section"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createSampleClientAction } from "@/lib/actions/sample-client"
import {
  sampleClientSchema,
  type SampleClientData,
  type SampleClientInput,
} from "@/lib/schemas/sample-client"
import { cn } from "@/lib/utils/cn"

interface TextFieldProps extends React.ComponentProps<typeof Input> {
  control: Control<SampleClientInput, unknown, SampleClientData>
  name: keyof SampleClientInput
  label: string
  optional?: boolean
  /** Largeur du champ : celle de la donnée attendue, pas celle de la colonne. */
  className: string
}

function TextField({ control, name, label, optional, className, ...input }: TextFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>
            {label}
            {optional && <span className="font-normal text-muted-foreground"> (facultatif)</span>}
          </FormLabel>
          <FormControl>
            <Input {...input} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

/** Une `div` par rangée, jamais un `flex-wrap` commun : il écraserait les champs larges. */
function Row({ stacked = true, children }: { stacked?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-start gap-4", stacked && "flex-col sm:flex-row")}>{children}</div>
  )
}

export function ClientForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const form = useForm<SampleClientInput, unknown, SampleClientData>({
    resolver: zodResolver(sampleClientSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      siren: "",
      street: "",
      postalCode: "",
      city: "",
      email: "",
      phone: "",
      contactName: "",
    },
  })
  const { control, formState } = form

  function onSubmit(data: SampleClientData) {
    startTransition(async () => {
      try {
        const result = await createSampleClientAction(data)
        if (result.error) {
          form.setError("root", { message: result.error })
          return
        }
      } catch (error) {
        // Réseau coupé : sans cela, `error.tsx` remplace la page et la saisie est perdue. Une
        // redirection Next passe aussi par une exception : elle, doit continuer.
        unstable_rethrow(error)
        form.setError("root", { message: "Création impossible. Réessayez." })
        return
      }
      router.push("/design-system/liste")
      toast("Exemple : client non enregistré")
    })
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="max-w-2xl space-y-(--density-section)"
      >
        <PageSection heading="Entreprise" className="space-y-3">
          <Row>
            <TextField
              control={control}
              name="name"
              label="Raison sociale"
              autoComplete="organization"
              className="w-full min-w-0 sm:flex-1"
            />
            <TextField
              control={control}
              name="siren"
              label="SIREN"
              inputMode="numeric"
              autoComplete="off"
              className="w-32 shrink-0"
            />
          </Row>
        </PageSection>

        <PageSection heading="Adresse" className="space-y-3">
          <TextField
            control={control}
            name="street"
            label="Numéro et voie"
            autoComplete="address-line1"
            className="w-full"
          />
          <Row stacked={false}>
            <TextField
              control={control}
              name="postalCode"
              label="Code postal"
              inputMode="numeric"
              autoComplete="postal-code"
              className="w-24 shrink-0"
            />
            <TextField
              control={control}
              name="city"
              label="Ville"
              autoComplete="address-level2"
              className="min-w-0 flex-1 sm:max-w-80"
            />
          </Row>
        </PageSection>

        <PageSection heading="Contact" className="space-y-3">
          <Row>
            <TextField
              control={control}
              name="email"
              label="E-mail"
              type="email"
              autoComplete="email"
              className="w-full min-w-0 sm:flex-1"
            />
            <TextField
              control={control}
              name="phone"
              label="Téléphone"
              optional
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className="w-44 shrink-0"
            />
          </Row>
          <TextField
            control={control}
            name="contactName"
            label="Nom"
            optional
            autoComplete="name"
            className="w-full sm:max-w-80"
          />
        </PageSection>

        {formState.errors.root && (
          <Alert variant="destructive">
            <AlertDescription>{formState.errors.root.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending} aria-busy={isPending} className="w-full sm:w-auto">
            <Plus aria-hidden="true" />
            {isPending ? "Création…" : "Créer le client"}
          </Button>
        </div>
      </form>
    </Form>
  )
}
