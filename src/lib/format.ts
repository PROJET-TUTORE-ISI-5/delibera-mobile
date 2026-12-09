/** Formats d'affichage en français. Les valeurs viennent de l'API, déjà arrondies. */

const DATE_HEURE = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

/** Instant UTC (ISO 8601) -> « 09/12/2026 14:03 », heure du téléphone. */
export function dateHeure(iso: string): string {
  return DATE_HEURE.format(new Date(iso));
}

/** Date (ISO) -> « 9 décembre 2026 ». */
export function dateLongue(iso: string): string {
  return DATE.format(new Date(iso));
}

/** Note : « 8,50 ». */
export function note(valeur: number): string {
  return valeur.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
