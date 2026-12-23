import type { SituationVue } from "./types";

/**
 * Vues de la liste des dossiers (maquette « Tableau de bord ») : tous, cas critiques, non statués.
 * Mêmes définitions que delibera-frontoffice (src/modules/deliberation/dossiers.ts).
 */
export type VueDossiers = "tous" | "critiques" | "non-statues";

/** Cas critique : la proposition est « À délibérer » ; il le reste après la décision du jury. */
export const estCasCritique = (s: SituationVue) => s.etatPropose === "A_DELIBERER";

/** Le jury n'a pas encore statué sur cette version. */
export const estNonStatue = (s: SituationVue) => s.etatDecide === null;

export function dansVue(s: SituationVue, vue: VueDossiers): boolean {
  if (vue === "critiques") return estCasCritique(s);
  if (vue === "non-statues") return estNonStatue(s);
  return true;
}
