import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";
import type { DeliberationVue } from "@/modules/deliberation/types";

import { pdfFictif, procesVerbauxFictifs, signerFictif, statistiquesFictives } from "./fictif";
import type {
  ProcesVerbalVue,
  Statistiques,
  StatistiquesDeliberation,
  StatistiquesJury,
  StatistiquesRattrapage,
} from "./types";

/** M8 – Documents et statistiques : routes de delibera-core-api, les mêmes que delibera-frontoffice. */

/** GET /deliberations/{id}/proces-verbaux : versions du PV, de la plus récente à la plus ancienne. */
export function lireProcesVerbaux(appeler: AppelAuthentifie, deliberationId: number): Promise<ProcesVerbalVue[]> {
  if (config.modeFictif) return procesVerbauxFictifs(deliberationId);
  return appeler<ProcesVerbalVue[]>(`/deliberations/${deliberationId}/proces-verbaux`);
}

/** POST /proces-verbaux/{id}/signature : réservé au président du jury, dernière version seulement. */
export function signerProcesVerbal(appeler: AppelAuthentifie, pvId: number): Promise<ProcesVerbalVue> {
  if (config.modeFictif) return signerFictif(pvId);
  return appeler<ProcesVerbalVue>(`/proces-verbaux/${pvId}/signature`, { methode: "POST" });
}

/** GET /proces-verbaux/{id}/fichier : le PDF du PV. */
export function lireFichierPv(appeler: AppelAuthentifie, pvId: number): Promise<ArrayBuffer> {
  if (config.modeFictif) return pdfFictif();
  return appeler<ArrayBuffer>(`/proces-verbaux/${pvId}/fichier`, { reponse: "binaire" });
}

/** GET /situations/{id}/releve?version= : relevé de situation (PDF) d'une version du dossier. */
export function lireReleve(appeler: AppelAuthentifie, situationId: number, version: number): Promise<ArrayBuffer> {
  if (config.modeFictif) return pdfFictif();
  return appeler<ArrayBuffer>(`/situations/${situationId}/releve`, { parametres: { version }, reponse: "binaire" });
}

/**
 * Onglet « Statistiques » d'une délibération : GET /statistiques, /statistiques/rattrapage et
 * /statistiques/jury, filtrés sur son année et son niveau. Aucun chiffre n'est calculé ici.
 */
export async function lireStatistiques(
  appeler: AppelAuthentifie,
  d: Pick<DeliberationVue, "id" | "anneeId" | "niveauId" | "statut">,
): Promise<StatistiquesDeliberation> {
  if (config.modeFictif) return statistiquesFictives(d.id, d.statut !== "CLOTUREE");
  const parametres = { anneeId: d.anneeId, niveauId: d.niveauId };
  const [ensemble, rattrapage, jury] = await Promise.all([
    appeler<Statistiques>("/statistiques", { parametres }),
    appeler<StatistiquesRattrapage>("/statistiques/rattrapage", { parametres }),
    appeler<StatistiquesJury>("/statistiques/jury", { parametres }),
  ]);
  return { ensemble, rattrapage, jury };
}
