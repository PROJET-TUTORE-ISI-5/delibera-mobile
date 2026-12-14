import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import { detailFictif, pageFictive } from "./fictif";
import type { DetailEntreeAudit, FiltreJournal, PageEntrees } from "./types";

/**
 * M9 – Journal d'audit (CU11), routes déjà livrées dans delibera-core-api (lecture seule).
 * L'école vient de la session : aucun identifiant d'école n'est envoyé (BNF12).
 */

/** GET /journal-audit?page= : 50 entrées, de la plus récente à la plus ancienne. `page` dès 0. */
export function lireJournal(appeler: AppelAuthentifie, page: number, filtre: FiltreJournal = {}): Promise<PageEntrees> {
  if (config.modeFictif) return pageFictive(page, filtre);
  return appeler<PageEntrees>("/journal-audit", { parametres: { page, ...filtre } });
}

/** GET /journal-audit/{id} : entrée, valeurs avant et après, historique de l'objet. */
export function lireEntree(appeler: AppelAuthentifie, id: number): Promise<DetailEntreeAudit> {
  if (config.modeFictif) return detailFictif(id);
  return appeler<DetailEntreeAudit>(`/journal-audit/${id}`);
}
