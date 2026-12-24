import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  actionsFictives,
  detailFictif,
  exportFictif,
  pageFictive,
} from "./fictif";
import type {
  ActionVue,
  DetailEntreeAudit,
  FiltreJournal,
  PageEntrees,
} from "./types";

/**
 * M9 – Journal d'audit (CU11), routes déjà livrées dans delibera-core-api (lecture seule).
 * L'école vient de la session : aucun identifiant d'école n'est envoyé (BNF12).
 */

/** GET /journal-audit?page= : 50 entrées, de la plus récente à la plus ancienne. `page` dès 0. */
export function lireJournal(
  appeler: AppelAuthentifie,
  page: number,
  filtre: FiltreJournal = {},
): Promise<PageEntrees> {
  if (config.modeFictif) return pageFictive(page, filtre);
  return appeler<PageEntrees>("/journal-audit", {
    parametres: { page, ...filtre },
  });
}

/** GET /journal-audit/{id} : entrée, valeurs avant et après, historique de l'objet. */
export function lireEntree(
  appeler: AppelAuthentifie,
  id: number,
): Promise<DetailEntreeAudit> {
  if (config.modeFictif) return detailFictif(id);
  return appeler<DetailEntreeAudit>(`/journal-audit/${id}`);
}

/** Nombre d'entrées qui répondent au filtre (totalElements de la première page). */
export async function compterEntrees(
  appeler: AppelAuthentifie,
  filtre: FiltreJournal,
): Promise<number> {
  return (await lireJournal(appeler, 0, filtre)).totalElements;
}

/** GET /journal-audit/actions : catalogue des actions, pour le filtre. */
export function lireActions(appeler: AppelAuthentifie): Promise<ActionVue[]> {
  if (config.modeFictif) return actionsFictives();
  return appeler<ActionVue[]>("/journal-audit/actions");
}

/**
 * GET /journal-audit/export : classeur XLSX des entrées filtrées (mêmes filtres que la liste).
 * L'API inscrit l'export au journal (JOURNAL_EXPORTE).
 */
export function exporterJournal(
  appeler: AppelAuthentifie,
  filtre: FiltreJournal,
): Promise<ArrayBuffer> {
  if (config.modeFictif) return exportFictif(filtre);
  return appeler<ArrayBuffer>("/journal-audit/export", {
    parametres: { ...filtre },
    reponse: "binaire",
  });
}
