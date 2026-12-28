import { traduire } from "@/i18n/traducteur";

import type { DeliberationVue } from "./types";

/**
 * Espace Jurys (JURY_CONSTITUER) : état de la composition de chaque délibération, lu dans le
 * jury renvoyé par l'API. Une délibération clôturée a un jury figé (l'API refuse la modification).
 */
export type EtatJury = "a-constituer" | "a-corriger" | "complet" | "fige";

export function etatJury(
  d: Pick<DeliberationVue, "statut" | "jury">,
): EtatJury {
  if (d.statut === "CLOTUREE") return "fige";
  const president = d.jury.some((m) => m.qualite === "PRESIDENT");
  const membres = d.jury.some((m) => m.qualite === "MEMBRE");
  if (!president || !membres) return "a-constituer";
  return d.jury.some((m) => !m.compteActif) ? "a-corriger" : "complet";
}

/** « 1 président, 3 membres », « aucun membre ». */
export function texteComposition(d: Pick<DeliberationVue, "jury">): string {
  const presidents = d.jury.filter((m) => m.qualite === "PRESIDENT").length;
  const membres = d.jury.length - presidents;
  if (d.jury.length === 0) return traduire("deliberation.jurys.aucunMembre");
  return traduire("deliberation.jurys.composition", { presidents, membres });
}
