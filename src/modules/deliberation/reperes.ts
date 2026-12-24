import { dateNumerique, jourMois } from "@/lib/format";
import type { DesignationJury, Habilitations, QualiteJury } from "@/lib/permissions";

import type { DeliberationVue, RegleFigee } from "./types";

/**
 * Repères d'affichage d'une délibération, lus dans les réponses de l'API (aucun calcul de
 * crédits ni d'état, BNF02) : seuils des règles figées, qualité dans le jury, dates.
 * Mêmes règles que delibera-frontoffice (src/modules/deliberation/reperes.ts).
 */

export type Seuils = { seuil: number; seuilLimite: number | null };

/** Seuil des crédits annuels commun à toutes les règles figées, sinon `undefined`. */
export function seuilCommun(regles: readonly RegleFigee[]): Seuils | undefined {
  const seuils = regles.flatMap((r) => {
    const c = r.conditions?.find((x) => x.variable === "CREDITS_ANNUELS" && x.operateur === "SUP_EGAL");
    return c ? [{ seuil: c.valeur, seuilLimite: c.seuilLimite }] : [];
  });
  const premier = seuils[0];
  if (!premier) return undefined;
  return seuils.every((s) => s.seuil === premier.seuil && s.seuilLimite === premier.seuilLimite) ? premier : undefined;
}

const nombre = (n: number) => String(n).replace(".", ",");

/** « seuil 45, limite 42 » (en-tête de la maquette), ou `undefined` sans seuil commun. */
export function texteSeuils(regles: readonly RegleFigee[]): string | undefined {
  const s = seuilCommun(regles);
  if (!s) return undefined;
  return s.seuilLimite === null ? `seuil ${nombre(s.seuil)}` : `seuil ${nombre(s.seuil)}, limite ${nombre(s.seuilLimite)}`;
}

/** « ING1 · 2025-2026 ». */
export function libelleDeliberation(d: Pick<DeliberationVue, "niveauCode" | "anneeCode">): string {
  return `${d.niveauCode} · ${d.anneeCode}`;
}

/** Qualité de l'utilisateur dans le jury de cette délibération (GET /moi), ou nulle. */
export function qualiteDans(h: Habilitations, deliberationId: number): QualiteJury | null {
  return h.jurys.find((j: DesignationJury) => j.deliberationId === deliberationId)?.qualite ?? null;
}

/** « Vous présidez le jury », « Vous siégez au jury », ou `undefined` hors du jury. */
export function texteQualite(qualite: QualiteJury | null): string | undefined {
  if (qualite === "PRESIDENT") return "Vous présidez le jury";
  if (qualite === "MEMBRE") return "Vous siégez au jury";
  return undefined;
}

/** « 10/12 » dans l'année en cours, « 04/07/2025 » sinon (maquette « Délibérations »). */
function jour(iso: string, maintenant: Date): string {
  return iso.startsWith(String(maintenant.getFullYear())) ? jourMois(iso) : dateNumerique(iso);
}

/** Étape datée de la délibération : « séance ouverte le 10/12 », « publiée le 04/07/2025 »… */
export function etapeDatee(d: DeliberationVue, maintenant = new Date()): string {
  const date = (iso: string) => jour(iso, maintenant);
  switch (d.statut) {
    case "EN_SEANCE":
    case "ROUVERTE":
      return d.dateSeance ? `séance ouverte le ${date(d.dateSeance)}` : "en séance";
    case "PRE_DELIBEREE":
      return d.datePreDeliberation ? `pré-délibérée le ${date(d.datePreDeliberation)}` : "pré-délibérée";
    case "CLOTUREE":
      if (d.datePublication) return `publiée le ${date(d.datePublication)}`;
      return d.dateCloture ? `clôturée le ${date(d.dateCloture)}` : "clôturée";
    default:
      return "en préparation";
  }
}

/** Sous-titre des écrans d'une délibération : « En séance depuis le 10/12 · seuil 45, limite 42 ». */
export function sousTitreDeliberation(d: DeliberationVue): string {
  const etape =
    d.statut === "EN_SEANCE" && d.dateSeance
      ? `En séance depuis le ${jourMois(d.dateSeance)}`
      : d.statut === "CLOTUREE" && d.dateCloture
        ? `Clôturée le ${jourMois(d.dateCloture)}${d.datePublication ? ` · publiée le ${jourMois(d.datePublication)}` : ""}`
        : etapeDatee(d).replace(/^./, (c) => c.toUpperCase());
  const seuils = d.statut === "CLOTUREE" ? undefined : texteSeuils(d.regles);
  return seuils ? `${etape} · ${seuils}` : etape;
}

/** Jour local au format ISO (« 2026-12-24 »). */
function jourIso(maintenant: Date): string {
  const deux = (n: number) => String(n).padStart(2, "0");
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/**
 * Délai de réclamation (fin renvoyée par l'API) : « Délai ouvert jusqu'au 26/12/2026 · 3 jours
 * restants », ou délai clos ; `undefined` avant la publication.
 */
export function texteDelai(d: DeliberationVue, maintenant = new Date()): { texte: string; ouvert: boolean } | undefined {
  if (!d.finDelaiReclamation) return undefined;
  const fin = d.finDelaiReclamation.slice(0, 10);
  const restants = Math.round((Date.parse(fin) - Date.parse(jourIso(maintenant))) / 86_400_000);
  if (restants < 0) return { texte: `Délai de réclamation clos depuis le ${dateNumerique(fin)}.`, ouvert: false };
  const reste = restants === 0 ? "dernier jour" : `${restants} jour${restants > 1 ? "s" : ""} restant${restants > 1 ? "s" : ""}`;
  return { texte: `Délai ouvert jusqu’au ${dateNumerique(fin)} · ${reste}.`, ouvert: true };
}

/** « 3f9a 1c07 … c21e » : début et fin d'une empreinte, lisibles à l'écran. */
export function empreinteCourte(empreinte: string): string {
  if (empreinte.length <= 12) return empreinte;
  return `${empreinte.slice(0, 4)} ${empreinte.slice(4, 8)} … ${empreinte.slice(-4)}`;
}

