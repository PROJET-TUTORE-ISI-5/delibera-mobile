import type { EtatChoisi } from "./types";

/**
 * Contrôles de saisie d'une décision du jury, avant l'envoi. L'API reste seule juge
 * (MOTIF_OBLIGATOIRE, UE_EXIGEES_INCOHERENTES) ; ces contrôles évitent seulement un aller-retour.
 * - aucune présélection : l'état doit être choisi (jamais SOUS_CONDITION par défaut) ;
 * - motif obligatoire pour toute décision et tout relèvement ;
 * - SOUS_CONDITION exige au moins une UE ; les autres états n'en acceptent aucune.
 */

export type SaisieDecision = { etat: EtatChoisi | null; motif: string; uesExigees: readonly unknown[] };

export type ErreursDecision = Partial<Record<"etat" | "motif" | "uesExigees", string>>;

export function controlerDecision(saisie: SaisieDecision): ErreursDecision {
  const erreurs: ErreursDecision = {};
  if (!saisie.etat) erreurs.etat = "Choisissez une décision.";
  if (saisie.motif.trim().length === 0) erreurs.motif = "Le motif est obligatoire.";
  if (saisie.etat === "SOUS_CONDITION" && saisie.uesExigees.length === 0) {
    erreurs.uesExigees = "Choisissez au moins une UE exigée.";
  }
  if (saisie.etat && saisie.etat !== "SOUS_CONDITION" && saisie.uesExigees.length > 0) {
    erreurs.uesExigees = "Les UE exigées ne valent que pour une décision « Sous condition ».";
  }
  return erreurs;
}

export function controlerRelevement(motif: string): string | null {
  return motif.trim().length === 0 ? "Le motif du relèvement est obligatoire." : null;
}
