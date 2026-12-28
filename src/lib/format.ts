import { langueCourante } from "@/i18n/langue";
import type { Langue } from "@/i18n/langues";
import { traduire } from "@/i18n/traducteur";

/**
 * Formats d'affichage dans la langue de l'interface (fiche 0019 du site) : français par défaut,
 * anglais britannique (jour avant le mois, comme en français). Les valeurs viennent de l'API,
 * déjà arrondies.
 */

const LOCALES: Record<Langue, string> = { fr: "fr-FR", en: "en-GB" };

/** Locale des formats de la langue courante (« fr-FR », « en-GB »). */
export function locale(): string {
  return LOCALES[langueCourante()];
}

const CACHE = new Map<string, Intl.DateTimeFormat>();

/** Format de date de la langue courante, créé une fois par langue. */
function format(nom: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const langue = langueCourante();
  const cle = `${langue}:${nom}`;
  let f = CACHE.get(cle);
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALES[langue], options);
    CACHE.set(cle, f);
  }
  return f;
}

const DATE_HEURE: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

const DATE: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "long",
  year: "numeric",
};

/** Instant UTC (ISO 8601) -> « 09/12/2026 14:03 », heure du téléphone. */
export function dateHeure(iso: string): string {
  return format("DATE_HEURE", DATE_HEURE).format(new Date(iso));
}

/** Date (ISO) -> « 9 décembre 2026 ». */
export function dateLongue(iso: string): string {
  return format("DATE", DATE).format(new Date(iso));
}

const MOIS_COURT: Intl.DateTimeFormatOptions = {
  month: "short",
  year: "numeric",
};
const JOUR_MOIS: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
};

/** Date (ISO) -> « 10 déc. 2026 », « 1er sept. 2025 » (maquette mobile). */
export function dateCourte(iso: string): string {
  const date = new Date(iso);
  const jour = date.getDate();
  const mois = format("MOIS_COURT", MOIS_COURT).format(date);
  return langueCourante() === "fr" ? `${jour === 1 ? "1er" : jour} ${mois}` : `${jour} ${mois}`;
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
  return format("JOUR_MOIS", JOUR_MOIS).format(new Date(iso));
}

/** Jour du téléphone au format ISO (« 2026-12-14 »), pour les filtres par jour de l'API. */
export function aujourdhuiIso(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, "0");
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Note : « 8,50 » (« 8.50 » en anglais) ; `langue` pour une donnée envoyée à l'API, en français. */
export function note(valeur: number, langue: Langue = langueCourante()): string {
  return valeur.toLocaleString(LOCALES[langue], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Nombre décimal tel que l'API le donne : « 12,5 » (« 12.5 » en anglais). */
export function nombre(valeur: number): string {
  return valeur.toLocaleString(LOCALES[langueCourante()], { maximumFractionDigits: 2 });
}

/** Pourcentage déjà calculé par l'API : « 58,4 % » (« 58.4% » en anglais). */
export function pourcentage(valeur: number): string {
  return langueCourante() === "fr" ? `${nombre(valeur)} %` : `${nombre(valeur)}%`;
}

/** Écart au seuil, fourni par l'API : « −2 », « +7 », « 0 » (signe moins typographique). */
export function ecart(valeur: number): string {
  if (valeur > 0) return `+${valeur}`;
  if (valeur < 0) return `−${Math.abs(valeur)}`;
  return "0";
}

/** « 1 crédit », « 3 crédits » (« 1 credit », « 3 credits »). */
export function credits(nombre: number): string {
  return traduire("commun.format.credits", { n: nombre });
}

const HEURE: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
};
const JOUR_MOIS_NUM: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
};
const JOUR_SEUL: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
};

/** Instant (ISO) -> « 17:00 », heure du téléphone. */
export function heure(iso: string): string {
  return format("HEURE", HEURE).format(new Date(iso));
}

/** Instant (ISO) -> « 10/12 17:00 » (historique d'un objet). */
export function jourHeure(iso: string): string {
  return `${format("JOUR_MOIS_NUM", JOUR_MOIS_NUM).format(new Date(iso))} ${heure(iso)}`;
}

/** Instant (ISO) -> « 22/12 · 17:00 » (ligne du journal). */
export function jourPointHeure(iso: string): string {
  return `${format("JOUR_MOIS_NUM", JOUR_MOIS_NUM).format(new Date(iso))} · ${heure(iso)}`;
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
  if (semaine === debutSemaine(maintenant)) return traduire("commun.format.cetteSemaine");
  if (semaine === debutSemaine(precedente)) return traduire("commun.format.semaineDerniere");
  const [a, m, j] = semaine.split("-").map(Number);
  return traduire("commun.format.semaineDu", {
    jour: format("JOUR_SEUL", JOUR_SEUL).format(new Date(a, m - 1, j)),
  });
}
