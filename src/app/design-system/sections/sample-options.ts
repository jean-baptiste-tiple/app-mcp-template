// Listes d'exemple du catalogue : assez longues et accentuées pour éprouver recherche et défilement.
const toOptions = (labels: readonly string[]) => labels.map((label) => ({ value: label, label }))

export const COUNTRIES = toOptions([
  "Algérie",
  "Allemagne",
  "Argentine",
  "Australie",
  "Autriche",
  "Belgique",
  "Brésil",
  "Canada",
  "Chine",
  "Corée du Sud",
  "Côte d'Ivoire",
  "Danemark",
  "Égypte",
  "Émirats arabes unis",
  "Espagne",
  "États-Unis",
  "Finlande",
  "France",
  "Grèce",
  "Inde",
  "Irlande",
  "Italie",
  "Japon",
  "Maroc",
  "Norvège",
  "Pays-Bas",
  "Portugal",
  "Sénégal",
  "Suède",
  "Tunisie",
])

export const THEMES = toOptions([
  "Achats",
  "Archives",
  "Communication",
  "Documentation technique et réglementaire",
  "Formation",
  "Informatique",
  "Juridique",
  "Logistique",
  "Qualité",
  "Recrutement",
  "Sécurité",
  "Trésorerie",
])

export const LONG_THEME = "Documentation technique et réglementaire"
