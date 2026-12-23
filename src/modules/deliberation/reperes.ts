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
