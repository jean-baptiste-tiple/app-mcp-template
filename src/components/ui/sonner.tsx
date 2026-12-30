"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const TONES = ["normal", "success", "info", "warning", "error"]

/** Sonner peint ses toasts avec ses propres bleu, vert et rouge : ses variables sont reliées aux
 * tokens du projet. L'état se lit sur l'icône, le texte garde le contraste du thème. */
const themeVariables = Object.fromEntries(
  TONES.flatMap((tone) => [
    [`--${tone}-bg`, "var(--popover)"],
    [`--${tone}-text`, "var(--popover-foreground)"],
    [`--${tone}-border`, "var(--border)"],
  ])
)

const Toaster = ({ style, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      style={{ ...themeVariables, ...style }}
      toastOptions={{
        classNames: {
          toast: "group toast group-[.toaster]:shadow-lg",
          success: "[&_[data-icon]]:text-success",
          warning: "[&_[data-icon]]:text-warning",
          error: "[&_[data-icon]]:text-destructive",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
