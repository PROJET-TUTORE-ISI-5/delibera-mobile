import { createTranslator } from "use-intl";

import type { TraducteurLibre } from "./cles";
import { langueCourante } from "./langue";
import type { Langue } from "./langues";
import { MESSAGES } from "./messages";

const CACHE = new Map<Langue, TraducteurLibre>();

/**
 * Traducteur de la langue courante, pour les fonctions appelées hors d'un composant (formats,
 * messages d'erreur du client API). Dans un composant : `useTranslations` ou `useTexte`.
 */
export function traducteurCourant(langue: Langue = langueCourante()): TraducteurLibre {
  let t = CACHE.get(langue);
  if (!t) {
    t = createTranslator({ locale: langue, messages: MESSAGES[langue] }) as unknown as TraducteurLibre;
    CACHE.set(langue, t);
  }
  return t;
}

/** Traduit une clé (avec ses variables) dans la langue courante. */
export function traduire(cle: string, valeurs?: Record<string, string | number>, langue?: Langue): string {
  return (traducteurCourant(langue) as unknown as (c: string, v?: object) => string)(cle, valeurs);
}

/**
 * Traducteur d'un espace du catalogue (`traducteurDe("seance")("cle", valeurs)`), dans la langue
 * courante : pour une fonction d'aide appelée pendant le rendu, qui ne peut pas appeler de hook.
 */
export function traducteurDe(espace: string): (cle: string, valeurs?: Record<string, string | number>) => string {
  return (cle, valeurs) => traduire(`${espace}.${cle}`, valeurs);
}
