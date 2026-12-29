import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  comptesDesignablesFictifs,
  confirmerNoteFictive,
  modifierJuryFictif,
  enregistrerReclamationFictive,
  exclureNoteFictive,
  lancerPreDeliberationFictive,
  ouvrirSeanceFictive,
  publierFictif,
  rattrapageFictif,
  saisirRattrapageFictif,
} from "./fictif-pilotage";
import {
  autoriserReouvertureFictive,
  confirmerEnLotFictif,
  deliberationFictive,
  deliberationsFictives,
  dossierFictif,
  reclamationsFictives,
  releverFictif,
  situationsFictives,
  statuerFictif,
  syntheseFictive,
  validerFictif,
} from "./fictif";
import { controlesFictifs } from "./fictif-controles";
import { simulationFictive } from "./fictif-simulation";
import { FILTRES_DELIBERATIONS, type FiltreDeliberations } from "./libelles";
import { libelleDeliberation } from "./reperes";
import type {
  ControlesDeliberation,
  SeuilSimule,
  SimulationDeliberation,
  CompteDesignable,
  DeliberationVue,
  DonneesDecision,
  DonneesJury,
  DonneesReclamation,
  DonneesRelevement,
  DossierVue,
  RapportCloture,
  RapportPreDeliberation,
  RattrapageVue,
  ReclamationVue,
  SaisieRattrapage,
  SituationVue,
  SyntheseDeliberation,
} from "./types";

/**
 * M7 – Délibération et jury : routes de delibera-core-api, les mêmes que delibera-frontoffice.
 * L'API ne renvoie que les délibérations et les dossiers du périmètre de l'utilisateur (A8) ;
 * l'école vient du jeton (BNF12). En mode fictif, rien n'est appelé (`fictif.ts`).
 */

/** GET /deliberations : délibérations visibles, de la plus récente à la plus ancienne. */
export function lireDeliberations(
  appeler: AppelAuthentifie,
): Promise<DeliberationVue[]> {
  if (config.modeFictif) return deliberationsFictives();
  return appeler<DeliberationVue[]>("/deliberations");
}

/** GET /deliberations/{id} : avec les règles figées (seuils) et la dernière réouverture. */
export function lireDeliberation(
  appeler: AppelAuthentifie,
  id: number,
): Promise<DeliberationVue> {
  if (config.modeFictif) return deliberationFictive(id);
  return appeler<DeliberationVue>(`/deliberations/${id}`);
}

/** GET /deliberations/{id}/situations : dossiers en vigueur de la délibération. */
export function lireSituations(
  appeler: AppelAuthentifie,
  id: number,
): Promise<SituationVue[]> {
  if (config.modeFictif) return situationsFictives(id);
  return appeler<SituationVue[]>(`/deliberations/${id}/situations`);
}

/** GET /situations/{id} : une version du dossier d'un étudiant. */
export function lireDossier(
  appeler: AppelAuthentifie,
  situationId: number,
): Promise<DossierVue> {
  if (config.modeFictif) return dossierFictif(situationId);
  return appeler<DossierVue>(`/situations/${situationId}`);
}

/** POST /propositions/{id}/decision : décision du jury ; renvoie le dossier à jour. */
export function statuer(
  appeler: AppelAuthentifie,
  propositionId: number,
  donnees: DonneesDecision,
): Promise<DossierVue> {
  if (config.modeFictif) return statuerFictif(propositionId, donnees);
  return appeler<DossierVue>(`/propositions/${propositionId}/decision`, {
    methode: "POST",
    corps: donnees,
  });
}

/** POST /deliberations/{id}/decisions : confirme des propositions en lot, avec un motif commun. */
export async function confirmerEnLot(
  appeler: AppelAuthentifie,
  deliberationId: number,
  propositionIds: number[],
  motif: string,
): Promise<number> {
  if (config.modeFictif)
    return confirmerEnLotFictif(deliberationId, propositionIds, motif);
  const reponse = await appeler<{ decisions: number }>(
    `/deliberations/${deliberationId}/decisions`,
    {
      methode: "POST",
      corps: { propositionIds, motif },
    },
  );
  return reponse.decisions;
}

/** POST /resultats-ec/{id}/relevement : relève une note ; l'API recalcule (nouvelle version). */
export function relever(
  appeler: AppelAuthentifie,
  resultatEcId: number,
  donnees: DonneesRelevement,
): Promise<DossierVue> {
  if (config.modeFictif) return releverFictif(resultatEcId, donnees);
  return appeler<DossierVue>(`/resultats-ec/${resultatEcId}/relevement`, {
    methode: "POST",
    corps: donnees,
  });
}

/** GET /deliberations/{id}/synthese : bilan avant la clôture (président du jury). */
export function lireSynthese(
  appeler: AppelAuthentifie,
  id: number,
): Promise<SyntheseDeliberation> {
  if (config.modeFictif) return syntheseFictive(id);
  return appeler<SyntheseDeliberation>(`/deliberations/${id}/synthese`);
}

/** GET /deliberations/{id}/controles : « Prêt à clôturer ? » (décision 0046). */
export function lireControles(
  appeler: AppelAuthentifie,
  id: number,
): Promise<ControlesDeliberation> {
  if (config.modeFictif) return controlesFictifs(id);
  return appeler<ControlesDeliberation>(`/deliberations/${id}/controles`);
}

/** GET /deliberations/{id}/simulation : règles figées et propositions actuelles (0047). */
export function lireSimulation(
  appeler: AppelAuthentifie,
  id: number,
): Promise<SimulationDeliberation> {
  if (config.modeFictif) return simulationFictive(id);
  return appeler<SimulationDeliberation>(`/deliberations/${id}/simulation`);
}

/** POST /deliberations/{id}/simulation : réévalue avec ces seuils, sans rien enregistrer. */
export function simulerSeuils(
  appeler: AppelAuthentifie,
  id: number,
  seuils: SeuilSimule[],
): Promise<SimulationDeliberation> {
  if (config.modeFictif) return simulationFictive(id, seuils);
  return appeler<SimulationDeliberation>(`/deliberations/${id}/simulation`, {
    methode: "POST",
    corps: { seuils },
  });
}

/** POST /deliberations/{id}/validation : valide et clôture (président du jury, DELIB_VALIDER). */
export function validerDeliberation(
  appeler: AppelAuthentifie,
  id: number,
): Promise<RapportCloture> {
  if (config.modeFictif) return validerFictif(id);
  return appeler<RapportCloture>(`/deliberations/${id}/validation`, {
    methode: "POST",
  });
}

/** GET /deliberations/{id}/reclamations. */
export function lireReclamations(
  appeler: AppelAuthentifie,
  id: number,
): Promise<ReclamationVue[]> {
  if (config.modeFictif) return reclamationsFictives(id);
  return appeler<ReclamationVue[]>(`/deliberations/${id}/reclamations`);
}

/** POST /deliberations/{id}/reouverture : le président autorise la réouverture demandée. */
export function autoriserReouverture(
  appeler: AppelAuthentifie,
  id: number,
  reclamationId: number,
  motif: string,
): Promise<ReclamationVue> {
  if (config.modeFictif)
    return autoriserReouvertureFictive(id, reclamationId, motif);
  return appeler<ReclamationVue>(`/deliberations/${id}/reouverture`, {
    methode: "POST",
    corps: { reclamationId, motif },
  });
}

/** POST /deliberations/{id}/pre-deliberation : lance ou relance le calcul (PREDELIB_LANCER). */
export function lancerPreDeliberation(
  appeler: AppelAuthentifie,
  id: number,
): Promise<RapportPreDeliberation> {
  if (config.modeFictif) return lancerPreDeliberationFictive(id);
  return appeler<RapportPreDeliberation>(
    `/deliberations/${id}/pre-deliberation`,
    { methode: "POST" },
  );
}

/** POST /deliberations/{id}/seance : ouvre la séance (PREDELIB_LANCER ou président du jury). */
export function ouvrirSeance(
  appeler: AppelAuthentifie,
  id: number,
): Promise<DeliberationVue> {
  if (config.modeFictif) return ouvrirSeanceFictive(id);
  return appeler<DeliberationVue>(`/deliberations/${id}/seance`, {
    methode: "POST",
  });
}

/** POST /deliberations/{id}/publication : publie les résultats et ouvre le délai (PV_GENERER). */
export async function publier(
  appeler: AppelAuthentifie,
  id: number,
): Promise<void> {
  if (config.modeFictif) return publierFictif(id);
  await appeler<unknown>(`/deliberations/${id}/publication`, {
    methode: "POST",
  });
}

/** GET /deliberations/{id}/rattrapage : notes attendues, saisies et signalées. */
export function lireRattrapage(
  appeler: AppelAuthentifie,
  id: number,
): Promise<RattrapageVue> {
  if (config.modeFictif) return rattrapageFictif(id);
  return appeler<RattrapageVue>(`/deliberations/${id}/rattrapage`);
}

/** POST /deliberations/{id}/rattrapage/notes : toutes les notes ou aucune (500 au plus). */
export function saisirRattrapage(
  appeler: AppelAuthentifie,
  id: number,
  notes: SaisieRattrapage[],
): Promise<RattrapageVue> {
  if (config.modeFictif) return saisirRattrapageFictif(id, notes);
  return appeler<RattrapageVue>(`/deliberations/${id}/rattrapage/notes`, {
    methode: "POST",
    corps: { notes },
  });
}

/** POST …/rattrapage/notes/{noteId}/confirmation : garde la note signalée. */
export function confirmerNoteSignalee(
  appeler: AppelAuthentifie,
  id: number,
  noteId: number,
): Promise<RattrapageVue> {
  if (config.modeFictif) return confirmerNoteFictive(id, noteId);
  return appeler<RattrapageVue>(
    `/deliberations/${id}/rattrapage/notes/${noteId}/confirmation`,
    { methode: "POST" },
  );
}

/** POST …/rattrapage/notes/{noteId}/exclusion : désactive la note ; la session normale reste. */
export function exclureNoteSignalee(
  appeler: AppelAuthentifie,
  id: number,
  noteId: number,
): Promise<RattrapageVue> {
  if (config.modeFictif) return exclureNoteFictive(id, noteId);
  return appeler<RattrapageVue>(
    `/deliberations/${id}/rattrapage/notes/${noteId}/exclusion`,
    { methode: "POST" },
  );
}

/** POST /deliberations/{id}/reclamations : enregistre une réclamation (RECLAMATION_TRAITER). */
export function enregistrerReclamation(
  appeler: AppelAuthentifie,
  id: number,
  donnees: DonneesReclamation,
): Promise<ReclamationVue> {
  if (config.modeFictif) return enregistrerReclamationFictive(id, donnees);
  return appeler<ReclamationVue>(`/deliberations/${id}/reclamations`, {
    methode: "POST",
    corps: donnees,
  });
}

/** GET /deliberations/{id}/comptes-designables (JURY_CONSTITUER). */
export function lireComptesDesignables(
  appeler: AppelAuthentifie,
  id: number,
): Promise<CompteDesignable[]> {
  if (config.modeFictif) return comptesDesignablesFictifs();
  return appeler<CompteDesignable[]>(
    `/deliberations/${id}/comptes-designables`,
  );
}

/** PUT /deliberations/{id}/jury : remplace la composition ; renvoie la délibération. */
export function modifierJury(
  appeler: AppelAuthentifie,
  id: number,
  donnees: DonneesJury,
): Promise<DeliberationVue> {
  if (config.modeFictif) return modifierJuryFictif(id, donnees);
  return appeler<DeliberationVue>(`/deliberations/${id}/jury`, {
    methode: "PUT",
    corps: donnees,
  });
}

/** Demande de réouverture en attente du président (gestionnaire, sur le site web). */
export function demandeEnAttente(r: ReclamationVue): boolean {
  return r.motifDemande !== null && r.dateReouverture === null;
}

/**
 * Filtre de la liste (puces et recherche) sur les délibérations déjà renvoyées : l'API ne prend
 * qu'un statut à la fois, les puces en regroupent plusieurs.
 */
export function filtrerDeliberations(
  liste: readonly DeliberationVue[],
  filtre: FiltreDeliberations,
  texte: string,
): DeliberationVue[] {
  const statuts =
    FILTRES_DELIBERATIONS.find((f) => f.valeur === filtre)?.statuts ?? null;
  const t = texte.trim().toLowerCase();
  return liste
    .filter(
      (d) => !statuts || (statuts as readonly string[]).includes(d.statut),
    )
    .filter(
      (d) =>
        !t ||
        `${libelleDeliberation(d)} ${d.cycleLibelle}`.toLowerCase().includes(t),
    );
}

/** Recherche par matricule ou nom sur les dossiers déjà renvoyés. */
export function filtrerSituations(
  liste: readonly SituationVue[],
  texte: string,
): SituationVue[] {
  const t = texte.trim().toLowerCase();
  if (!t) return [...liste];
  return liste.filter((s) =>
    `${s.matricule} ${s.prenom} ${s.nom}`.toLowerCase().includes(t),
  );
}
