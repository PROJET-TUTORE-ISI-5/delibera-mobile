/** Formats d'affichage en français. Les valeurs viennent de l'API, déjà arrondies. */

const DATE_HEURE = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DATE = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

/** Instant UTC (ISO 8601) -> « 09/12/2026 14:03 », heure du téléphone. */
export function dateHeure(iso: string): string {
  return DATE_HEURE.format(new Date(iso));
}

/** Date (ISO) -> « 9 décembre 2026 ». */
export function dateLongue(iso: string): string {
  return DATE.format(new Date(iso));
}

const MOIS_COURT = new Intl.DateTimeFormat("fr-FR", {
  month: "short",
  year: "numeric",
});
const JOUR_MOIS = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Date (ISO) -> « 10 déc. 2026 », « 1er sept. 2025 » (maquette mobile). */
export function dateCourte(iso: string): string {
  const date = new Date(iso);
  const jour = date.getDate();
  return `${jour === 1 ? "1er" : jour} ${MOIS_COURT.format(date)}`;
}

/** Date (ISO, « 2026-12-10 » ou « 2026-12-10T09:00:00 ») -> « 10/12 », sans passer par un fuseau. */
export function jourMois(iso: string): string {
  const [, m, j] = iso.slice(0, 10).split("-");
  return `${j}/${m}`;
}

/** Date (ISO) -> « 15/12/2026 », sans passer par un fuseau. */
export function dateNumerique(iso: string): string {
  const [a, m, j] = iso.slice(0, 10).split("-");
  return `${j}/${m}/${a}`;
}

/** Date (ISO) -> « samedi 12 décembre ». */
export function jourEtMois(iso: string): string {
  return JOUR_MOIS.format(new Date(iso));
}

/** Jour du téléphone au format ISO (« 2026-12-14 »), pour les filtres par jour de l'API. */
export function aujourdhuiIso(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, "0");
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Note : « 8,50 ». */
export function note(valeur: number): string {
  return valeur.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Écart au seuil, fourni par l'API : « −2 », « +7 », « 0 » (signe moins typographique). */
export function ecart(valeur: number): string {
  if (valeur > 0) return `+${valeur}`;
  if (valeur < 0) return `−${Math.abs(valeur)}`;
  return "0";
}

/** « 1 crédit », « 3 crédits ». */
export function credits(nombre: number): string {
  return `${nombre} crédit${nombre > 1 ? "s" : ""}`;
}

const HEURE = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
});
const JOUR_MOIS_NUM = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
});
const JOUR_SEUL = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
});

/** Instant (ISO) -> « 17:00 », heure du téléphone. */
export function heure(iso: string): string {
  return HEURE.format(new Date(iso));
}

/** Instant (ISO) -> « 10/12 17:00 » (historique d'un objet). */
export function jourHeure(iso: string): string {
  return `${JOUR_MOIS_NUM.format(new Date(iso))} ${heure(iso)}`;
}

/** Instant (ISO) -> « 22/12 · 17:00 » (ligne du journal). */
export function jourPointHeure(iso: string): string {
  return `${JOUR_MOIS_NUM.format(new Date(iso))} · ${heure(iso)}`;
}

/** Lundi (« 2026-12-21 ») de la semaine d'un instant, dans le fuseau du téléphone. */
export function debutSemaine(date: Date): string {
  const lundi = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  return aujourdhuiIso(lundi);
}

/**
 * Intitulé de la semaine d'une entrée (maquette « Journal d'audit ») : « Cette semaine »,
 * « Semaine dernière », sinon « Semaine du 7 décembre ». Semaines du lundi au dimanche.
 * `maintenant` : pour les tests.
 */
export function intituleSemaine(iso: string, maintenant = new Date()): string {
  const semaine = debutSemaine(new Date(iso));
  const precedente = new Date(maintenant);
  precedente.setDate(precedente.getDate() - 7);
  if (semaine === debutSemaine(maintenant)) return "Cette semaine";
  if (semaine === debutSemaine(precedente)) return "Semaine dernière";
  const [a, m, j] = semaine.split("-").map(Number);
  return `Semaine du ${JOUR_SEUL.format(new Date(a, m - 1, j))}`;
}
