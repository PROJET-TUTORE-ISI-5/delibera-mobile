import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";
import type { Habilitations } from "@/lib/permissions";

import {
  deciderFictif,
  deliberationFictive,
  deliberationsFictives,
  dossierFictif,
  releverFictif,
  situationsFictives,
} from "./fictif";
import type {
  DecisionSaisie,
  Deliberation,
  Dossier,
  LigneSituation,
  RechercheDeliberations,
  RechercheSituations,
  RelevementSaisi,
} from "./types";

/**
 * M7 – Délibération et jury. [Proposition] Routes du SPEC deliberation de delibera-frontoffice
 * (§4) ; tant que config.deliberationDisponible est faux, tout est fictif.
 */

export function lireDeliberations(
  appeler: AppelAuthentifie,
  h: Habilitations,
  recherche: RechercheDeliberations = {},
): Promise<Deliberation[]> {
  if (!config.deliberationDisponible) {
    return deliberationsFictives(h.jurys, h.permissions.includes("DOSSIER_CONSULTER"), recherche);
  }
  const parametres: Record<string, string> = {};
  if (recherche.etat && recherche.etat !== "TOUTES") parametres.etat = recherche.etat;
  if (recherche.texte?.trim()) parametres.texte = recherche.texte.trim();
  return appeler<Deliberation[]>("/deliberations", { parametres });
}

export function lireDeliberation(appeler: AppelAuthentifie, id: number): Promise<Deliberation> {
  if (!config.deliberationDisponible) return deliberationFictive(id);
  return appeler<Deliberation>(`/deliberations/${id}`);
}

export function lireSituations(
  appeler: AppelAuthentifie,
  id: number,
  recherche: RechercheSituations = {},
): Promise<LigneSituation[]> {
  if (!config.deliberationDisponible) return situationsFictives(id, recherche);
  const texte = recherche.texte?.trim();
  return appeler<LigneSituation[]>(`/deliberations/${id}/situations`, { parametres: texte ? { texte } : {} });
}

export function lireDossier(appeler: AppelAuthentifie, situationId: number): Promise<Dossier> {
  if (!config.deliberationDisponible) return dossierFictif(situationId);
  return appeler<Dossier>(`/situations/${situationId}`);
}

export async function deciderDossier(
  appeler: AppelAuthentifie,
  dossier: Pick<Dossier, "situationId" | "propositionId">,
  saisie: DecisionSaisie,
): Promise<void> {
  if (!config.deliberationDisponible) return deciderFictif(dossier.situationId, saisie);
  await appeler(`/propositions/${dossier.propositionId}/decision`, { methode: "POST", corps: saisie });
}

export async function releverNote(appeler: AppelAuthentifie, situationId: number, saisie: RelevementSaisi): Promise<void> {
  if (!config.deliberationDisponible) return releverFictif(situationId, saisie);
  await appeler(`/resultats-ec/${saisie.resultatEcId}/relevement`, {
    methode: "POST",
    corps: { motif: saisie.motif, verrou: saisie.verrou },
  });
}
