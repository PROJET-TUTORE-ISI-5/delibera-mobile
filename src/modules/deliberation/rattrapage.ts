import type { LigneRattrapage, RattrapageVue } from "./types";

/**
 * Écran « Résultats de rattrapage » : lecture d'une note tapée (virgule ou point, 0 à 20, deux
 * décimales au plus) et dénombrement des lignes renvoyées par l'API. L'API contrôle à nouveau.
 */

/** Note tapée : nombre, `null` si le champ est vide, `"invalide"` sinon. */
export function lireNote(texte: string): number | null | "invalide" {
  const t = texte.trim().replace(",", ".");
  if (!t) return null;
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(t)) return "invalide";
  const n = Number(t);
  return n >= 0 && n <= 20 ? n : "invalide";
}

/** Ligne qui reçoit une note dans la saisie (les signalées se traitent à part). */
export function estSaisissable(l: LigneRattrapage): boolean {
  return l.etat === "A_SAISIR" || l.etat === "SAISIE";
}

/** Ligne signalée : rattrapage sur un EC acquis en session normale, confirmée ou non. */
export function estSignalee(l: LigneRattrapage): boolean {
  return l.etat === "SIGNALEE" || l.etat === "CONFIRMEE";
}

/** Compteurs de la maquette : attendues, saisies, absences, à saisir, signalées. */
export function compteursRattrapage(r: Pick<RattrapageVue, "lignes">) {
  const nb = (f: (l: LigneRattrapage) => boolean) => r.lignes.filter(f).length;
  return {
    attendues: r.lignes.length,
    saisies: nb((l) => l.etat === "SAISIE"),
    absences: nb((l) => l.etat === "ABSENTE"),
    aSaisir: nb((l) => l.etat === "A_SAISIR"),
    signalees: nb(estSignalee),
  };
}
