import { traduireMessage } from "@/i18n/cles";
import type { Langue } from "@/i18n/langues";
import { traducteurCourant } from "@/i18n/traducteur";

/**
 * Traduit une clé du catalogue (ou une clé avec variables, `cleMessage`) pour un test, en
 * français par défaut, langue des tests d'écran : les fonctions pures rendent des clés, les
 * tests vérifient le texte affiché.
 */
export function texte(cle: string, langue: Langue = "fr"): string {
  return traduireMessage(traducteurCourant(langue), cle);
}
