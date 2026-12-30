/** « Côte d'Ivoire » devient « cote d'ivoire » : comparaison sans accents ni casse. */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
}

/** Vrai si `text` contient chaque mot de `search`, dans n'importe quel ordre. */
export function matchesSearch(text: string, search: string): boolean {
  const target = normalize(text)
  return normalize(search)
    .split(/\s+/)
    .every((word) => target.includes(word))
}
