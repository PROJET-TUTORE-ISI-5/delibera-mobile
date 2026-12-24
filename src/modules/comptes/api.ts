import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  actionFictive,
  comptesFictifs,
  ficheFictive,
  lienActivationFictif,
} from "./fictif";
import { ORDRE_STATUTS } from "./libelles";
import type {
  FicheCompte,
  NombresComptes,
  PageComptes,
  StatutCompte,
} from "./types";

/**
 * Comptes de l'école (UTILISATEUR_GERER) : routes de delibera-core-api. L'école vient du jeton
 * (BNF12) ; chaque action est journalisée par l'API.
 */

export const TAILLE_PAGE_COMPTES = 30;

/** GET /utilisateurs : recherche et état (décision 0036), par nom puis prénom. */
export function lireComptes(
  appeler: AppelAuthentifie,
  {
    recherche = "",
    statut = null,
    page = 0,
    taille = TAILLE_PAGE_COMPTES,
  }: {
    recherche?: string;
    statut?: StatutCompte | null;
    page?: number;
    taille?: number;
  },
): Promise<PageComptes> {
  if (config.modeFictif) return comptesFictifs(recherche, statut, page, taille);
  return appeler<PageComptes>("/utilisateurs", {
    parametres: {
      recherche: recherche.trim() || undefined,
      statut: statut ?? undefined,
      page,
      size: taille,
    },
  });
}

/** Nombre de comptes par état : une page d'un compte par état, son total suffit. */
export async function compterComptes(
  appeler: AppelAuthentifie,
): Promise<NombresComptes> {
  const pages = await Promise.all(
    ORDRE_STATUTS.map((statut) => lireComptes(appeler, { statut, taille: 1 })),
  );
  return Object.fromEntries(
    ORDRE_STATUTS.map((s, i) => [s, pages[i]!.totalElements]),
  ) as NombresComptes;
}

/** GET /utilisateurs/{id}. */
export function lireFiche(
  appeler: AppelAuthentifie,
  id: number,
): Promise<FicheCompte> {
  if (config.modeFictif) return ficheFictive(id);
  return appeler<FicheCompte>(`/utilisateurs/${id}`);
}

export type ActionCompte =
  | "desactivation"
  | "reactivation"
  | "deverrouillage"
  | "reinitialisation-double-authentification";

/** POST /utilisateurs/{id}/{action} : renvoie la fiche à jour. */
export function agirSurCompte(
  appeler: AppelAuthentifie,
  id: number,
  action: ActionCompte,
): Promise<FicheCompte> {
  if (config.modeFictif) return actionFictive(id, action);
  return appeler<FicheCompte>(`/utilisateurs/${id}/${action}`, {
    methode: "POST",
  });
}

/** POST /utilisateurs/{id}/lien-activation : renvoie un lien valable 72 h (204). */
export function renvoyerLienActivation(
  appeler: AppelAuthentifie,
  id: number,
): Promise<void> {
  if (config.modeFictif) return lienActivationFictif(id);
  return appeler<void>(`/utilisateurs/${id}/lien-activation`, {
    methode: "POST",
  });
}
