import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  creerFictive,
  ecolesFictives,
  ficheFictive,
  modifierFictive,
  reactiverFictive,
  suspendreFictive,
  utilisationFictive,
} from "./fictif";
import type {
  EcoleCliente,
  FicheEcole,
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
