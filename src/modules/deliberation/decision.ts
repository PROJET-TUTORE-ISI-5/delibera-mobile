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

/**
 * Note saisie pour « Relever une autre note » : un nombre (virgule acceptée), au-dessus de la note
 * actuelle et au plus 20. Renvoie la note, ou le message d'erreur.
 */
export function lireNoteRelevee(saisie: string, actuelle: number | null): { note: number } | { erreur: string } {
  const texte = saisie.trim().replace(",", ".");
  const note = Number(texte);
  if (!texte || !Number.isFinite(note)) return { erreur: "Saisissez la nouvelle note." };
  if (note > 20) return { erreur: "La note relevée ne peut pas dépasser 20." };
  if (actuelle !== null && note <= actuelle) return { erreur: "La note relevée doit dépasser la note actuelle." };
  return { note };
}
