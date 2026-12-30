// Message rendu au client pour une erreur Supabase. `error.message`, `details` et `hint` contiennent
// des noms de tables et de colonnes : ils se journalisent, ils ne se rendent pas.

/** PostgrestError porte `code`, StorageError `statusCode`, AuthError `status`. */
type SupabaseLikeError = { code?: string; statusCode?: string; status?: number }

const ERROR_MESSAGES: Record<string, string> = {
  "23505": "Cette entrée existe déjà",
  "23503": "Référence invalide",
  "23514": "Valeur non autorisée",
  "40001": "Conflit temporaire, réessayez",
  "42501": "Accès non autorisé",
  "57014": "La requête a pris trop de temps",
  PGRST116: "Aucun résultat trouvé", // zéro OU plusieurs lignes avec `.single()`
  PGRST301: "Session expirée, reconnectez-vous", // jeton expiré, pas « trop de résultats »
  PGRST202: "Opération indisponible", // fonction absente : base en retard sur le code
  PGRST204: "Opération indisponible", // colonne absente : base en retard sur le code
}

export function handleSupabaseError(error: SupabaseLikeError): string {
  const code = error.code ?? error.statusCode ?? String(error.status ?? "")
  return ERROR_MESSAGES[code] ?? "Une erreur est survenue"
}
