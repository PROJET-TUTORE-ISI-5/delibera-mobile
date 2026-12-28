import { useMemo } from "react";
import { useTranslations } from "use-intl";

import { traduireMessage, type TraducteurLibre } from "./cles";

/** Traduit une clé du catalogue (éventuellement avec variables, `cleMessage`) ; un autre texte passe tel quel. */
export type Texte = (cle: string) => string;

/**
 * Traducteur des clés portées par les tables et fonctions pures (`libelle: "deliberation.statuts.X"`),
 * comme sur le site (fiche 0019 de delibera-frontoffice).
 */
export function useTexte(): Texte {
  const t = useTranslations() as unknown as TraducteurLibre;
  return useMemo(() => (cle: string) => traduireMessage(t, cle), [t]);
}

/** Le traducteur racine, typé pour les fonctions pures qui reçoivent `t: TraducteurLibre`. */
export function useTraducteurLibre(): TraducteurLibre {
  return useTranslations() as unknown as TraducteurLibre;
}

/** Traduit chaque texte d'une entrée de table (`{ titre: "module.cle", … }`) en gardant sa forme. */
export function traduireEntree<T extends Record<string, string>>(texte: Texte, entree: T): T {
  return Object.fromEntries(Object.entries(entree).map(([k, v]) => [k, texte(v)])) as T;
}
