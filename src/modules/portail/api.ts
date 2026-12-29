import { appelerApi, type AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  activationEtudiantFictive,
  connexionEtudiantFictive,
  dettesFictives,
  depotFictif,
  moiEtudiantFictif,
  parcoursFictif,
  reclamationsFictives,
  releveFictif,
  renouvellementEtudiantFictif,
} from "./fictif";
import type {
  AnneeEtudiant,
  DepotReclamation,
  DetteEtudiant,
  JetonsEtudiant,
  MoiEtudiant,
  ReclamationEtudiant,
} from "./types";

/**
 * Routes de l'espace étudiant (décision 0048 de l'API). Jeton de renouvellement dans le corps,
 * comme le client mobile du personnel ; le jeton d'accès étudiant n'ouvre que /etudiant/**.
 */
const AUTH = "/auth/etudiant";

export function connecterEtudiant(
  ecole: string,
  matricule: string,
  motDePasse: string,
): Promise<JetonsEtudiant> {
  if (config.modeFictif) return connexionEtudiantFictive(ecole, matricule, motDePasse);
  return appelerApi(`${AUTH}/connexion`, {
    methode: "POST",
    corps: { ecole, matricule, motDePasse },
  });
}

export function activerEtudiant(
  ecole: string,
  matricule: string,
  code: string,
  motDePasse: string,
): Promise<JetonsEtudiant> {
  if (config.modeFictif) return activationEtudiantFictive(code);
  return appelerApi(`${AUTH}/activation`, {
    methode: "POST",
    corps: { ecole, matricule, code, motDePasse },
  });
}

export function renouvelerEtudiant(jetonRenouvellement: string): Promise<JetonsEtudiant> {
  if (config.modeFictif) return renouvellementEtudiantFictif(jetonRenouvellement);
  return appelerApi(`${AUTH}/renouvellement`, {
    methode: "POST",
    corps: { jetonRenouvellement },
  });
}

export async function deconnecterEtudiant(jetonRenouvellement: string): Promise<void> {
  if (config.modeFictif) return;
  await appelerApi(`${AUTH}/deconnexion`, { methode: "POST", corps: { jetonRenouvellement } });
}

export function lireMoiEtudiant(jetonAcces: string): Promise<MoiEtudiant> {
  if (config.modeFictif) return moiEtudiantFictif();
  return appelerApi("/etudiant/moi", { jeton: jetonAcces });
}

export function lireParcours(appeler: AppelAuthentifie): Promise<AnneeEtudiant[]> {
  if (config.modeFictif) return parcoursFictif();
  return appeler("/etudiant/parcours");
}

export function lireDettes(appeler: AppelAuthentifie): Promise<DetteEtudiant[]> {
  if (config.modeFictif) return dettesFictives();
  return appeler("/etudiant/dettes");
}

export function lireReclamations(appeler: AppelAuthentifie): Promise<ReclamationEtudiant[]> {
  if (config.modeFictif) return reclamationsFictives();
  return appeler("/etudiant/reclamations");
}

export function deposerReclamation(
  appeler: AppelAuthentifie,
  depot: DepotReclamation,
): Promise<ReclamationEtudiant> {
  if (config.modeFictif) return depotFictif(depot);
  return appeler("/etudiant/reclamations", { methode: "POST", corps: depot });
}

/** Relevé de notes PDF d'une année publiée. */
export function lireReleve(appeler: AppelAuthentifie, situationId: number): Promise<ArrayBuffer> {
  if (config.modeFictif) return releveFictif();
  return appeler(`/etudiant/situations/${situationId}/releve`, { reponse: "binaire" });
}
