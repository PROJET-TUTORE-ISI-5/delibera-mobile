import type { AppelAuthentifie } from "@/lib/api/client";

import { retirerAppareil } from "./api";
import { enregistrerJetonInscrit, lireJetonInscrit } from "./stockage";

/**
 * Retire ce téléphone du compte qui se déconnecte (décision 0051 de l'API) : la personne
 * suivante ne reçoit pas ses notifications. Le choix du compte reste noté : il retrouvera ses
 * push à sa prochaine connexion. Hors ligne, le retrait est abandonné sans bloquer la sortie.
 */
export async function retirerALaDeconnexion(appeler: AppelAuthentifie): Promise<void> {
  const jeton = await lireJetonInscrit();
  if (!jeton) return;
  try {
    await retirerAppareil(appeler, jeton);
  } catch {
    // La déconnexion passe avant tout.
  }
  await enregistrerJetonInscrit(null);
}
