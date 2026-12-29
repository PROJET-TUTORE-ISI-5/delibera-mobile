import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  creerFictive,
  ecolesFictives,
  ficheFictive,
  inviterAdministrateurFictif,
  modifierFictive,
  reactiverFictive,
  remplacerAdministrateurFictif,
  renvoyerLienAdministrateurFictif,
  suspendreFictive,
  utilisationFictive,
} from "./fictif";
import type {
  AdministrateurEcole,
  EcoleCliente,
  FicheEcole,
  IdentiteAdministrateur,
  ModificationEcole,
  NouvelleEcole,
  PageEcoles,
  UtilisationPlateforme,
} from "./types";

/**
 * CU15 – Console de la plateforme (ECOLE_GERER), routes déjà livrées dans delibera-core-api.
 * Chaque création, modification, suspension ou réactivation est journalisée par l'API.
 */

/** GET /ecoles : toutes les écoles (une page de 200, tri par code ; la plateforme en compte peu). */
export function lireEcoles(appeler: AppelAuthentifie): Promise<PageEcoles> {
  if (config.modeFictif) return ecolesFictives();
  return appeler<PageEcoles>("/ecoles", { parametres: { size: 200 } });
}

/** GET /ecoles/{id}/fiche : école, administrateur initial, utilisation. */
export function lireFicheEcole(
  appeler: AppelAuthentifie,
  id: number,
): Promise<FicheEcole> {
  if (config.modeFictif) return ficheFictive(id);
  return appeler<FicheEcole>(`/ecoles/${id}/fiche`);
}

/** GET /plateforme/utilisation?mois=6 : écoles par statut, connexions par mois. */
export function lireUtilisation(
  appeler: AppelAuthentifie,
): Promise<UtilisationPlateforme> {
  if (config.modeFictif) return utilisationFictive();
  return appeler<UtilisationPlateforme>("/plateforme/utilisation", {
    parametres: { mois: 6 },
  });
}

/** POST /ecoles : école et premier administrateur (lien d'activation de 72 h). */
export function creerEcole(
  appeler: AppelAuthentifie,
  n: NouvelleEcole,
): Promise<EcoleCliente> {
  if (config.modeFictif) return creerFictive(n);
  return appeler<EcoleCliente>("/ecoles", { methode: "POST", corps: n });
}

/** PATCH /ecoles/{id} : nom, fuseau horaire, double authentification. */
export function modifierEcole(
  appeler: AppelAuthentifie,
  id: number,
  m: ModificationEcole,
): Promise<EcoleCliente> {
  if (config.modeFictif) return modifierFictive(id, m);
  return appeler<EcoleCliente>(`/ecoles/${id}`, { methode: "PATCH", corps: m });
}

/** POST /ecoles/{id}/suspension : motif inscrit au journal ; les sessions de l'école sont fermées. */
export function suspendreEcole(
  appeler: AppelAuthentifie,
  id: number,
  motif: string,
): Promise<EcoleCliente> {
  if (config.modeFictif) return suspendreFictive(id, motif);
  return appeler<EcoleCliente>(`/ecoles/${id}/suspension`, {
    methode: "POST",
    corps: { motif },
  });
}

/** POST /ecoles/{id}/reactivation. */
export function reactiverEcole(
  appeler: AppelAuthentifie,
  id: number,
): Promise<EcoleCliente> {
  if (config.modeFictif) return reactiverFictive(id);
  return appeler<EcoleCliente>(`/ecoles/${id}/reactivation`, {
    methode: "POST",
  });
}

// --- Administrateurs de l'école (décision 0045) ---

/**
 * POST /ecoles/{id}/administrateurs : un administrateur de plus, à tout moment. Adresse libre :
 * lien d'activation (72 h) ; compte d'une autre école : invitation (7 jours).
 */
export function inviterAdministrateur(
  appeler: AppelAuthentifie,
  ecoleId: number,
  a: IdentiteAdministrateur,
): Promise<AdministrateurEcole> {
  if (config.modeFictif) return inviterAdministrateurFictif(ecoleId, a);
  return appeler<AdministrateurEcole>(`/ecoles/${ecoleId}/administrateurs`, {
    methode: "POST",
    corps: a,
  });
}

/**
 * PUT /ecoles/{id}/administrateurs/{utilisateurId} : remplace un administrateur qui n'a pas encore
 * rejoint l'école (mauvaise adresse, lien jamais ouvert) ; l'ancien lien ne vaut plus.
 */
export function remplacerAdministrateur(
  appeler: AppelAuthentifie,
  ecoleId: number,
  utilisateurId: number,
  a: IdentiteAdministrateur,
): Promise<AdministrateurEcole> {
  if (config.modeFictif)
    return remplacerAdministrateurFictif(ecoleId, utilisateurId, a);
  return appeler<AdministrateurEcole>(
    `/ecoles/${ecoleId}/administrateurs/${utilisateurId}`,
    { methode: "PUT", corps: a },
  );
}

/** POST /ecoles/{id}/administrateurs/{utilisateurId}/lien : lien d'activation ou d'invitation. */
export function renvoyerLienAdministrateur(
  appeler: AppelAuthentifie,
  ecoleId: number,
  utilisateurId: number,
): Promise<AdministrateurEcole> {
  if (config.modeFictif)
    return renvoyerLienAdministrateurFictif(ecoleId, utilisateurId);
  return appeler<AdministrateurEcole>(
    `/ecoles/${ecoleId}/administrateurs/${utilisateurId}/lien`,
    { methode: "POST" },
  );
}
